// What the public /q/:token page is allowed to see of a quote.
//
// DELIBERATELY FREE OF DENO APIs AND REMOTE IMPORTS, so `src/lib/publicQuote.test.ts`
// can import it: that pulls this file into both `tsc` and vitest, which
// `supabase/functions/` otherwise sits outside of (see CLAUDE.md).
//
// Why this exists: the Quote Generator persists its working state into
// `lines_snapshot` / `extras_snapshot`, and that state carries the partner
// (NMI) cost of every line — `cost`, `perEvent.cost`, `gatewayFees[].cost` and
// `platformCost`. accept-quote used to return both snapshots verbatim to anyone
// holding the acceptance link, so a merchant could read our wholesale cost and
// margin straight out of the network tab. CLAUDE.md's first rule forbids that.
//
// This is an ALLOW-LIST: only the fields the acceptance page renders survive.
// A new cost-like field added to the generator later is dropped by default
// rather than leaked by default. The acceptance hash is unaffected — it is
// computed in handleAccept from the database row, never from this output.

/**
 * Server-side copy of `stripInternalCostRefs` (src/lib/redactCost.ts).
 *
 * Deno cannot import from `src/`, so the two regexes are duplicated here. The
 * parity test in `src/lib/publicQuote.test.ts` runs both over the same corpus
 * and fails if they ever disagree — change both together.
 */
const PARENTHETICAL_COST =
  /\s*\([^)]*\b(?:partner|wholesale|underlying)\s+cost[^)]*\)/gi;
const TRAILING_COST_CLAUSE =
  /\s*(?:NMI\s+partner|(?:partner|wholesale|underlying)\s+cost)\b[\s\S]*$/gi;

export function scrubCostText(text: string | null | undefined): string {
  if (!text) return "";
  let out = text.replace(PARENTHETICAL_COST, "").replace(TRAILING_COST_CLAUSE, "");
  out = out.replace(/\s{2,}/g, " ").replace(/\s+([.)])/g, "$1").trim();
  if (out && !/[.!?]$/.test(out)) out += ".";
  return out;
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  !!v && typeof v === "object" && !Array.isArray(v);

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Copy only `keys` that are present; scrub the ones named in `scrub`. */
function pick(src: unknown, keys: readonly string[], scrub: readonly string[] = []): Json | null {
  if (!isObject(src)) return null;
  const out: Json = {};
  for (const k of keys) {
    if (!(k in src)) continue;
    const v = src[k];
    out[k] = scrub.includes(k) && typeof v === "string" ? scrubCostText(v) : v;
  }
  return out;
}

const LINE_KEYS = ["id", "label", "description", "resale", "enabled", "bundled"] as const;
const PER_EVENT_KEYS = ["label", "resale"] as const;
const GATEWAY_FEE_KEYS = ["id", "label", "description", "resale", "cadence", "enabled"] as const;
const ANCILLARY_KEYS = [
  "id",
  "label",
  "description",
  "amount",
  "cadence",
  "enabled",
  "waivedDescription",
] as const;
const ACTIVATION_KEYS = ["enabled", "label", "description", "amount"] as const;

export function toPublicLine(line: unknown): Json | null {
  const out = pick(line, LINE_KEYS, ["description"]);
  if (!out) return null;
  const perEvent = pick((line as Json).perEvent, PER_EVENT_KEYS);
  if (perEvent) out.perEvent = perEvent;
  return out;
}

const publicLines = (lines: unknown): Json[] =>
  asArray(lines).map(toPublicLine).filter((l): l is Json => l !== null);

/**
 * The extras the page renders: gateway fees, ancillary fees, activation and the
 * platform resale price. `platformCost` and every `cost` are dropped.
 */
export function toPublicExtras(extras: unknown): Json | null {
  if (!isObject(extras)) return null;
  const out: Json = {};
  if ("gatewayFees" in extras) {
    out.gatewayFees = asArray(extras.gatewayFees)
      .map((f) => pick(f, GATEWAY_FEE_KEYS, ["description"]))
      .filter((f): f is Json => f !== null);
  }
  if ("ancillary" in extras) {
    out.ancillary = asArray(extras.ancillary)
      .map((a) => pick(a, ANCILLARY_KEYS, ["description", "waivedDescription"]))
      .filter((a): a is Json => a !== null);
  }
  if ("activation" in extras) {
    out.activation = pick(extras.activation, ACTIVATION_KEYS, ["description"]);
  }
  if ("platformResale" in extras) out.platformResale = extras.platformResale;
  return out;
}

/**
 * `lines_snapshot` comes in two shapes: the current array of lines, and the
 * legacy single object that embedded `lines` alongside the extras. Both are
 * reduced to their public fields; the legacy shape is preserved so the page's
 * detection of it keeps working.
 */
export function toPublicLinesSnapshot(snapshot: unknown): unknown {
  if (Array.isArray(snapshot)) return publicLines(snapshot);
  if (isObject(snapshot)) {
    return { ...(toPublicExtras(snapshot) ?? {}), lines: publicLines(snapshot.lines) };
  }
  return [];
}

/** The quote row with both snapshots reduced to what a merchant may see. */
export function toPublicQuote<T extends { lines_snapshot?: unknown; extras_snapshot?: unknown }>(
  quote: T,
): T {
  return {
    ...quote,
    lines_snapshot: toPublicLinesSnapshot(quote.lines_snapshot),
    extras_snapshot: toPublicExtras(quote.extras_snapshot),
  };
}
