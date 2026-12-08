import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Imported from supabase/functions/_shared on purpose: this pulls the module
// into tsc and vitest, which `supabase/functions/` otherwise sits outside of.
import {
  scrubCostText,
  toPublicExtras,
  toPublicLinesSnapshot,
  toPublicQuote,
} from "../../supabase/functions/_shared/public-quote";
import { stripInternalCostRefs } from "./redactCost";

/** Every key anywhere in a JSON value, however deeply nested. */
function allKeys(value: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => allKeys(v, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      out.add(k);
      allKeys(v, out);
    }
  }
  return out;
}

const COST_KEYS = ["cost", "platformCost", "margin", "monthlyMargin", "monthly_cost"];

// Shaped like what QuoteGeneratorDialog persists today.
const currentQuote = {
  id: "q1",
  quote_number: "MH-0001",
  monthly_resale: 149,
  lines_snapshot: [
    {
      id: "text2pay",
      label: "Text to Pay",
      description: "Pay-by-text payment links. NMI partner cost $5/mo + $0.18/txn.",
      cost: 5,
      resale: 15,
      perEvent: { label: "per text", cost: 0.18, resale: 0.35 },
      enabled: true,
      bundled: false,
      margin: 10, // a field the generator might add later: must not leak
    },
  ],
  extras_snapshot: {
    gatewayFees: [
      {
        id: "monthly",
        label: "Gateway fee",
        description: "Monthly gateway access (partner cost $10).",
        cost: 10,
        resale: 25,
        cadence: "monthly",
        enabled: true,
      },
    ],
    ancillary: [
      {
        id: "setup",
        label: "Setup",
        description: "One-time setup. Wholesale cost $50.",
        amount: 99,
        cadence: "one_time",
        enabled: true,
        waivedDescription: "Pass-through only — no MerchantHaus markup applied.",
      },
    ],
    activation: { enabled: true, label: "Activation", description: "Gateway activation", amount: 199 },
    platformCost: 25,
    platformResale: 99,
  },
};

describe("toPublicQuote", () => {
  const out = toPublicQuote(currentQuote);

  it("drops every cost and margin field, at any depth", () => {
    const keys = allKeys(out);
    for (const k of COST_KEYS) expect(keys.has(k), `leaked "${k}"`).toBe(false);
  });

  it("keeps what the acceptance page renders", () => {
    const [line] = out.lines_snapshot as Array<Record<string, unknown>>;
    expect(line).toMatchObject({
      id: "text2pay",
      label: "Text to Pay",
      resale: 15,
      enabled: true,
      bundled: false,
      perEvent: { label: "per text", resale: 0.35 },
    });
    expect(out.extras_snapshot).toMatchObject({
      gatewayFees: [{ id: "monthly", resale: 25, cadence: "monthly", enabled: true }],
      ancillary: [{ id: "setup", amount: 99, cadence: "one_time", enabled: true }],
      activation: { enabled: true, label: "Activation", amount: 199 },
      platformResale: 99,
    });
  });

  it("scrubs partner-cost wording out of every description", () => {
    const text = JSON.stringify(out);
    expect(text).not.toMatch(/partner cost|NMI partner|wholesale cost/i);
    const [line] = out.lines_snapshot as Array<{ description: string }>;
    expect(line.description).toBe("Pay-by-text payment links.");
  });

  it("leaves the non-snapshot columns alone", () => {
    expect(out.id).toBe("q1");
    expect(out.quote_number).toBe("MH-0001");
    expect(out.monthly_resale).toBe(149);
  });

  it("reduces the legacy single-object lines_snapshot and keeps its shape", () => {
    const legacy = {
      lines: currentQuote.lines_snapshot,
      ...currentQuote.extras_snapshot,
    };
    const publicLegacy = toPublicLinesSnapshot(legacy) as Record<string, unknown>;
    expect(Array.isArray(publicLegacy)).toBe(false);
    expect(Array.isArray(publicLegacy.lines)).toBe(true);
    expect(publicLegacy.gatewayFees).toBeDefined();
    for (const k of COST_KEYS) expect(allKeys(publicLegacy).has(k), `leaked "${k}"`).toBe(false);
  });

  it("tolerates missing and malformed snapshots", () => {
    expect(toPublicLinesSnapshot(null)).toEqual([]);
    expect(toPublicLinesSnapshot("nonsense")).toEqual([]);
    expect(toPublicExtras(null)).toBeNull();
    expect(toPublicExtras([])).toBeNull();
    expect(toPublicLinesSnapshot([null, 3, { id: "x", cost: 1 }])).toEqual([{ id: "x" }]);
  });
});

describe("scrubCostText mirrors stripInternalCostRefs", () => {
  // The edge function cannot import from src/, so the redaction regexes are
  // duplicated. If one copy changes without the other, this fails.
  const corpus = [
    "Pay-by-text payment links. NMI partner cost $5/mo + $0.18/txn.",
    "Swiped/dipped/keyed mobile acceptance via card reader. NMI partner cost $2.50/mo/device.",
    "B2B/B2G interchange optimization. NMI partner: $25 setup + $25/mo + $0.25/txn.",
    "Merchant rate: $0.95 (partner cost $0.45).",
    "Level III optimization. Partner cost $25 setup.",
    "Refreshes saved cards to reduce involuntary churn.",
    "Merchant rate: $0.50 (pass-through).",
    "Gateway activation",
    "Underlying cost passed through at $0.10 per item",
    "",
  ];

  it.each(corpus)("%j", (text) => {
    expect(scrubCostText(text)).toBe(stripInternalCostRefs(text));
  });

  it("handles null and undefined the same way", () => {
    expect(scrubCostText(null)).toBe(stripInternalCostRefs(null));
    expect(scrubCostText(undefined)).toBe(stripInternalCostRefs(undefined));
  });
});

describe("accept-quote is wired to the sanitizer", () => {
  const src = readFileSync(
    resolve(process.cwd(), "supabase/functions/accept-quote/index.ts"),
    "utf8",
  );

  it("imports toPublicQuote", () => {
    expect(src).toMatch(/import \{ toPublicQuote \} from "\.\.\/_shared\/public-quote\.ts"/);
  });

  it("never returns the raw quote row", () => {
    // `json({ quote, ...` or `json({ quote })` would send the snapshots verbatim.
    expect(src).not.toMatch(/json\(\{\s*quote\s*[,}]/);
  });
});
