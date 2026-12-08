// Deal write paths shared by every screen that creates or kills a deal.
//
// Before this module, "create a deal" lived only in the /pipeline page. The
// same NewApplicationModal opened from /opportunities (and from the header's
// +New fallback, Home's "New opportunity" and the Accounts page) was wired to
// a list refresh instead, so a rep could fill in the whole form, press submit
// and save nothing. "Mark as dead" was written twice and the two copies had
// drifted: one stored an invalid stage and no outcome, and both killed the
// whole account even when it had other live or won deals.
//
// Keep the pure builders (buildApplicationRows, accountShouldDie) free of I/O
// so they stay unit-tested; the async functions are thin wrappers over them.

import { supabase } from "@/integrations/supabase/client";
import type { ApplicationFormData } from "@/components/NewApplicationModal";
import { normaliseEmail, normalisePhone } from "@/lib/leadIntake";
import type { OpportunityStage } from "@/types/opportunity";

/**
 * Where a new deal starts. The legacy 'application_started' value was migrated
 * to 'discovery' in Feb 2026 and is no longer a stage; writing it only worked
 * because migrateStage() quietly maps it back on read.
 */
export const NEW_DEAL_STAGE: OpportunityStage = "discovery";

const text = (v: string | null | undefined): string | null => {
  const t = (v ?? "").replace(/\s+/g, " ").trim();
  return t ? t : null;
};

const CONTACT_CLEANERS = {
  first_name: text,
  last_name: text,
  fax: text,
  email: (v: string | null | undefined) => {
    const t = text(v);
    return t ? normaliseEmail(t) : null;
  },
  phone: (v: string | null | undefined) => {
    const t = text(v);
    return t ? text(normalisePhone(t)) : null;
  },
} as const;

/**
 * Clean one contact field the way Lead intake always has: trimmed, emails
 * lower-cased, phones stripped of anything but digits and phone punctuation,
 * empty -> null. Unknown fields keep the old `value || null` behaviour.
 *
 * Only Lead intake used to do this, so the same person typed twice on
 * /contacts became two rows, and the call webhook (which matches on digits)
 * could not link a call to a phone saved with stray characters.
 */
export function cleanContactField(field: string, value: string | null | undefined): string | null {
  const clean = (CONTACT_CLEANERS as Record<string, (v: string | null | undefined) => string | null>)[field];
  return clean ? clean(value) : value || null;
}

/** Escape LIKE wildcards so an address containing `_` or `%` matches literally. */
export const escapeLike = (v: string): string => v.replace(/[\\%_]/g, (c) => `\\${c}`);

/**
 * An existing contact with this email, compared case-insensitively. `ilike`
 * with escaped wildcards is a case-insensitive equality test, so rows saved
 * before emails were lower-cased still match.
 */
export async function findContactByEmail(
  email: string | null | undefined,
): Promise<{ id: string; first_name: string | null; last_name: string | null } | null> {
  const clean = cleanContactField("email", email);
  if (!clean) return null;
  const { data } = await supabase
    .from("contacts")
    .select("id, first_name, last_name")
    .ilike("email", escapeLike(clean))
    .limit(1)
    .maybeSingle();
  return data ?? null;
}

/** The three rows a new application writes, cleaned before they reach the database. */
export function buildApplicationRows(f: ApplicationFormData) {
  return {
    account: {
      name: text(f.companyName) ?? "",
      address1: text(f.address),
      address2: text(f.address2),
      city: text(f.city),
      state: text(f.state),
      zip: text(f.zip),
      country: text(f.country),
      website: text(f.website),
    },
    contact: {
      first_name: cleanContactField("first_name", f.firstName),
      last_name: cleanContactField("last_name", f.lastName),
      email: cleanContactField("email", f.email),
      phone: cleanContactField("phone", f.phone),
      fax: cleanContactField("fax", f.fax),
    },
    opportunity: {
      stage: NEW_DEAL_STAGE,
      // Written explicitly: the column defaults to 'processing' and
      // getServiceType() trusts it first, so a gateway-only application
      // created without it reloaded into the processing lane.
      service_type: f.serviceType,
      referral_source: text(f.referralSource),
      username: text(f.username),
      processing_services:
        f.serviceType === "processing" && f.processingServices.length > 0
          ? f.processingServices
          : f.serviceType === "gateway_only"
            ? []
            : null,
      value_services: f.valueServices
        ? [f.valueServices]
        : f.serviceType === "gateway_only"
          ? ["Gateway"]
          : null,
      timezone: text(f.timezone),
      language: text(f.language),
      agree_to_terms: true,
    },
  };
}

interface Actor {
  id?: string | null;
  email?: string | null;
}

/**
 * Create the account (unless an existing one was picked), the contact (likewise)
 * and the opportunity, and log the creation. Throws on any write failure, so
 * callers can show one error toast.
 */
export async function createApplication(
  formData: ApplicationFormData,
  actor: Actor | null | undefined,
): Promise<{ opportunityId: string; accountId: string; contactId: string }> {
  const rows = buildApplicationRows(formData);
  if (!formData.existingAccountId && !rows.account.name) {
    throw new Error("A company name is required");
  }

  let accountId = formData.existingAccountId;
  if (!accountId) {
    const { data, error } = await supabase.from("accounts").insert(rows.account).select("id").single();
    if (error) throw error;
    accountId = data.id;
  }

  let contactId = formData.existingContactId;
  if (!contactId) {
    const { data, error } = await supabase
      .from("contacts")
      .insert({ ...rows.contact, account_id: accountId })
      .select("id")
      .single();
    if (error) throw error;
    contactId = data.id;
  }

  const { data: opp, error: oppError } = await supabase
    .from("opportunities")
    .insert({ ...rows.opportunity, account_id: accountId, contact_id: contactId })
    .select("id")
    .single();
  if (oppError) throw oppError;

  // Best-effort: the deal exists whether or not the activity row lands. The
  // id comes straight from the insert — the old code re-queried "newest deal
  // for this account and contact", which could pick up someone else's.
  await supabase.from("activities").insert({
    opportunity_id: opp.id,
    type: "opportunity_created",
    description: `Opportunity created for ${rows.account.name || "existing account"}`,
    user_id: actor?.id ?? null,
    user_email: actor?.email ?? null,
  });

  return { opportunityId: opp.id, accountId, contactId };
}

export interface SiblingDeal {
  status?: string | null;
  stage?: string | null;
  outcome_status?: string | null;
}

/**
 * An account only dies with its last deal: every *other* deal on it must be
 * dead too, and none of them won. Killing a live merchant's account because a
 * side opportunity went quiet hid it from every account list.
 */
export function accountShouldDie(otherDeals: SiblingDeal[]): boolean {
  return otherDeals.every(
    (d) => d.status === "dead" && d.stage !== "closed_won" && d.outcome_status !== "closed_won",
  );
}

/** The reason recorded when a deal is marked dead without a chosen outcome. */
export const MARK_DEAD_REASON = "non_responsive"; // config/outcomeReasons.ts, no_decision

/** Raised instead of overwriting a won deal's outcome. */
export class DealIsWonError extends Error {
  constructor() {
    super("This deal is won. Record a different outcome instead of marking it dead.");
    this.name = "DealIsWonError";
  }
}

const isWon = (d: SiblingDeal) => d.stage === "closed_won" || d.outcome_status === "closed_won";

/**
 * The update that marks a deal dead. Three rules:
 * - a won deal is refused (the button was offered on won deals, and both old
 *   copies overwrote the win: one replaced the stage, one the outcome);
 * - an outcome already recorded (lost, disqualified, declined) is kept — only
 *   the status changes;
 * - otherwise it records 'no_decision' / 'non_responsive', the canonical pair.
 *   The old 'No response' label matched no reason in OUTCOME_REASONS, so loss
 *   reports filed these deals in a bucket of their own.
 * The stage is never touched: 'closed_lost' is not a stage, and storing it
 * made migrateStage() show the dead deal as Discovery.
 */
export function deadDealUpdate(
  current: SiblingDeal,
  actor: Actor | null | undefined,
  nowIso: string,
): Record<string, string | null> {
  if (isWon(current)) throw new DealIsWonError();
  if (current.outcome_status) return { status: "dead" };
  return {
    status: "dead",
    outcome_status: "no_decision",
    outcome_reason: MARK_DEAD_REASON,
    outcome_closed_at: nowIso,
    outcome_closed_by: actor?.email ?? null,
  };
}

/** Mark a deal dead (see deadDealUpdate), and its account only if nothing else on it is alive. */
export async function markDealDead(
  opportunity: { id: string; account_id?: string | null },
  actor: Actor | null | undefined,
): Promise<{ accountMarkedDead: boolean }> {
  // Read the row rather than trust the caller's copy, which may be stale.
  const { data: current, error: readError } = await supabase
    .from("opportunities")
    .select("stage, outcome_status")
    .eq("id", opportunity.id)
    .single();
  if (readError) throw readError;

  const { error } = await supabase
    .from("opportunities")
    .update(deadDealUpdate(current ?? {}, actor, new Date().toISOString()))
    .eq("id", opportunity.id);
  if (error) throw error;

  let accountMarkedDead = false;
  if (opportunity.account_id) {
    const { data: siblings, error: siblingsError } = await supabase
      .from("opportunities")
      .select("status, stage, outcome_status")
      .eq("account_id", opportunity.account_id)
      .neq("id", opportunity.id);
    // If we can't tell, leave the account alone: a wrongly-dead account is
    // the worse failure of the two.
    if (!siblingsError && accountShouldDie(siblings ?? [])) {
      const { error: accountError } = await supabase
        .from("accounts")
        .update({ status: "dead" })
        .eq("id", opportunity.account_id);
      accountMarkedDead = !accountError;
    }
  }

  await supabase.from("activities").insert({
    opportunity_id: opportunity.id,
    type: "status_change",
    description: "Marked as Dead/Archived",
    user_id: actor?.id ?? null,
    user_email: actor?.email ?? null,
  });

  return { accountMarkedDead };
}
