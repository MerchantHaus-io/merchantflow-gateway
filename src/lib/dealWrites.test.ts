import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = { table: string; op: string; payload?: unknown };

const mocks = vi.hoisted(() => ({
  calls: [] as Call[],
  siblings: [] as Array<Record<string, unknown>>,
  siblingsError: null as unknown,
  existingContact: null as unknown,
  currentDeal: {} as Record<string, unknown>,
}));

vi.mock("@/integrations/supabase/client", () => {
  const from = (table: string) => ({
    insert: (payload: unknown) => {
      mocks.calls.push({ table, op: "insert", payload });
      const result = { data: { id: `${table}-new` }, error: null };
      return {
        select: () => ({ single: async () => result }),
        then: (resolve: (v: unknown) => unknown) => resolve({ error: null }),
      };
    },
    update: (payload: unknown) => {
      mocks.calls.push({ table, op: "update", payload });
      return { eq: async () => ({ error: null }) };
    },
    select: () => ({
      eq: () => ({
        neq: async () => ({ data: mocks.siblings, error: mocks.siblingsError }),
        single: async () => ({ data: mocks.currentDeal, error: null }),
      }),
      ilike: (column: string, pattern: string) => {
        mocks.calls.push({ table, op: "ilike", payload: { column, pattern } });
        return { limit: () => ({ maybeSingle: async () => ({ data: mocks.existingContact, error: null }) }) };
      },
    }),
  });
  return { supabase: { from } };
});

import {
  NEW_DEAL_STAGE,
  accountShouldDie,
  buildApplicationRows,
  cleanContactField,
  createApplication,
  DealIsWonError,
  deadDealUpdate,
  escapeLike,
  MARK_DEAD_REASON,
  findContactByEmail,
  markDealDead,
} from "./dealWrites";
import type { ApplicationFormData } from "@/components/NewApplicationModal";
import { OUTCOME_REASONS } from "@/config/outcomeReasons";

const form = (over: Partial<ApplicationFormData> = {}): ApplicationFormData => ({
  serviceType: "processing",
  companyName: "  Acme   Coffee  ",
  address: "",
  address2: "",
  city: " Austin ",
  state: "TX",
  zip: "",
  country: "",
  website: " acme.example ",
  firstName: " Dana ",
  lastName: "Lee",
  email: "  Dana.Lee@Example.COM ",
  phone: " (512) 555-0100 ext ",
  fax: "",
  username: "",
  processingServices: ["Credit Card"],
  valueServices: "",
  referralSource: "",
  timezone: "",
  language: "",
  ...over,
});

beforeEach(() => {
  mocks.calls.length = 0;
  mocks.siblings = [];
  mocks.siblingsError = null;
  mocks.existingContact = null;
  mocks.currentDeal = { stage: "qualified", outcome_status: null };
});

describe("buildApplicationRows", () => {
  it("trims, collapses whitespace and nulls empty fields", () => {
    const { account, contact } = buildApplicationRows(form());
    expect(account.name).toBe("Acme Coffee");
    expect(account.city).toBe("Austin");
    expect(account.address1).toBeNull();
    expect(account.website).toBe("acme.example");
    expect(contact.first_name).toBe("Dana");
    expect(contact.fax).toBeNull();
  });

  it("lower-cases the email and strips junk from the phone", () => {
    const { contact } = buildApplicationRows(form());
    expect(contact.email).toBe("dana.lee@example.com");
    expect(contact.phone).toBe("(512) 555-0100");
  });

  it("starts every deal in a real stage, never the legacy application_started", () => {
    expect(buildApplicationRows(form()).opportunity.stage).toBe("discovery");
    expect(NEW_DEAL_STAGE).not.toBe("application_started");
  });

  it("writes service_type, so a gateway deal does not reload into the processing lane", () => {
    expect(buildApplicationRows(form()).opportunity.service_type).toBe("processing");
    expect(
      buildApplicationRows(form({ serviceType: "gateway_only" })).opportunity.service_type,
    ).toBe("gateway_only");
  });

  it("keeps the service-type rules the pipeline page used", () => {
    expect(buildApplicationRows(form()).opportunity.processing_services).toEqual(["Credit Card"]);
    const gateway = buildApplicationRows(form({ serviceType: "gateway_only", processingServices: [] }));
    expect(gateway.opportunity.processing_services).toEqual([]);
    expect(gateway.opportunity.value_services).toEqual(["Gateway"]);
  });
});

describe("createApplication", () => {
  it("writes account, contact, deal and activity, linking each to the last", async () => {
    const out = await createApplication(form(), { id: "u1", email: "rep@example.com" });
    expect(mocks.calls.map((c) => `${c.op}:${c.table}`)).toEqual([
      "insert:accounts",
      "insert:contacts",
      "insert:opportunities",
      "insert:activities",
    ]);
    expect(mocks.calls[1].payload).toMatchObject({ account_id: "accounts-new" });
    expect(mocks.calls[2].payload).toMatchObject({
      account_id: "accounts-new",
      contact_id: "contacts-new",
      stage: "discovery",
    });
    expect(mocks.calls[3].payload).toMatchObject({ opportunity_id: "opportunities-new" });
    expect(out).toEqual({
      opportunityId: "opportunities-new",
      accountId: "accounts-new",
      contactId: "contacts-new",
    });
  });

  it("reuses a picked account and contact instead of duplicating them", async () => {
    await createApplication(form({ existingAccountId: "a1", existingContactId: "c1" }), null);
    expect(mocks.calls.map((c) => `${c.op}:${c.table}`)).toEqual([
      "insert:opportunities",
      "insert:activities",
    ]);
    expect(mocks.calls[0].payload).toMatchObject({ account_id: "a1", contact_id: "c1" });
  });

  it("refuses a new account with no name rather than writing a blank one", async () => {
    await expect(createApplication(form({ companyName: "   " }), null)).rejects.toThrow(/company name/i);
    expect(mocks.calls).toEqual([]);
  });
});

describe("accountShouldDie", () => {
  it("dies with its last deal", () => {
    expect(accountShouldDie([])).toBe(true);
    expect(accountShouldDie([{ status: "dead", stage: "qualified" }])).toBe(true);
  });

  it("survives while another deal is live or won", () => {
    expect(accountShouldDie([{ status: "active", stage: "discovery" }])).toBe(false);
    expect(accountShouldDie([{ status: "dead", stage: "closed_won" }])).toBe(false);
    expect(accountShouldDie([{ status: "dead", outcome_status: "closed_won" }])).toBe(false);
    expect(accountShouldDie([{ status: null }])).toBe(false);
  });
});

describe("deadDealUpdate", () => {
  const now = "2026-12-08T00:00:00.000Z";

  it("records the canonical no-decision reason", () => {
    expect(deadDealUpdate({ stage: "qualified" }, { email: "rep@example.com" }, now)).toEqual({
      status: "dead",
      outcome_status: "no_decision",
      outcome_reason: "non_responsive",
      outcome_closed_at: now,
      outcome_closed_by: "rep@example.com",
    });
    // The reason must be one the reports and re-engagement rules know.
    expect(OUTCOME_REASONS.no_decision.map((r) => r.value)).toContain(MARK_DEAD_REASON);
  });

  it("keeps an outcome that was already recorded", () => {
    expect(deadDealUpdate({ outcome_status: "closed_lost" }, null, now)).toEqual({ status: "dead" });
  });

  it("refuses a won deal rather than overwrite the win", () => {
    expect(() => deadDealUpdate({ stage: "closed_won" }, null, now)).toThrow(DealIsWonError);
    expect(() => deadDealUpdate({ outcome_status: "closed_won" }, null, now)).toThrow(DealIsWonError);
  });
});

describe("markDealDead", () => {
  it("writes nothing for a won deal", async () => {
    mocks.currentDeal = { stage: "closed_won", outcome_status: "closed_won" };
    await expect(markDealDead({ id: "o1", account_id: "a1" }, null)).rejects.toBeInstanceOf(DealIsWonError);
    expect(mocks.calls.filter((c) => c.op !== "ilike")).toEqual([]);
  });

  it("records a no_decision outcome and never writes the fake closed_lost stage", async () => {
    await markDealDead({ id: "o1", account_id: "a1" }, { email: "rep@example.com" });
    const dealUpdate = mocks.calls.find((c) => c.op === "update" && c.table === "opportunities");
    expect(dealUpdate?.payload).toMatchObject({ status: "dead", outcome_status: "no_decision" });
    expect(dealUpdate?.payload).not.toHaveProperty("stage");
  });

  it("kills the account only when no other deal is alive", async () => {
    mocks.siblings = [{ status: "active", stage: "qualified" }];
    const kept = await markDealDead({ id: "o1", account_id: "a1" }, null);
    expect(kept.accountMarkedDead).toBe(false);
    expect(mocks.calls.some((c) => c.table === "accounts")).toBe(false);

    mocks.calls.length = 0;
    mocks.siblings = [{ status: "dead", stage: "discovery" }];
    const killed = await markDealDead({ id: "o1", account_id: "a1" }, null);
    expect(killed.accountMarkedDead).toBe(true);
    expect(mocks.calls).toContainEqual({ table: "accounts", op: "update", payload: { status: "dead" } });
  });

  it("leaves the account alone when it cannot read the other deals", async () => {
    mocks.siblingsError = new Error("network");
    const out = await markDealDead({ id: "o1", account_id: "a1" }, null);
    expect(out.accountMarkedDead).toBe(false);
    expect(mocks.calls.some((c) => c.table === "accounts")).toBe(false);
  });
});

describe("cleanContactField", () => {
  it("cleans the contact fields and nulls blanks", () => {
    expect(cleanContactField("email", "  Pat@Example.COM ")).toBe("pat@example.com");
    expect(cleanContactField("email", "mailto:pat@example.com")).toBe("pat@example.com");
    expect(cleanContactField("phone", "+1 (512) 555-0100 call me")).toBe("+1 (512) 555-0100");
    expect(cleanContactField("first_name", "  Pat  ")).toBe("Pat");
    expect(cleanContactField("last_name", "   ")).toBeNull();
    expect(cleanContactField("email", undefined)).toBeNull();
  });

  it("leaves fields it does not know about as they were", () => {
    expect(cleanContactField("notes", "  keep  my   spacing ")).toBe("  keep  my   spacing ");
    expect(cleanContactField("notes", "")).toBeNull();
  });
});

describe("findContactByEmail", () => {
  it("escapes LIKE wildcards so _ and % match literally", async () => {
    expect(escapeLike("a_b%c\\d")).toBe("a\\_b\\%c\\\\d");
    await findContactByEmail(" First_Last@Example.com ");
    expect(mocks.calls).toContainEqual({
      table: "contacts",
      op: "ilike",
      payload: { column: "email", pattern: "first\\_last@example.com" },
    });
  });

  it("returns the match, and skips the lookup for a blank email", async () => {
    mocks.existingContact = { id: "c9", first_name: "Pat", last_name: null };
    await expect(findContactByEmail("pat@example.com")).resolves.toEqual(mocks.existingContact);
    mocks.calls.length = 0;
    await expect(findContactByEmail("  ")).resolves.toBeNull();
    expect(mocks.calls).toEqual([]);
  });
});
