import { describe, it, expect, vi } from "vitest";
import { capeTownToday, defaultSequenceStart, enrolLeadInSequence, enrolPayload, sequenceWebsite } from "./leadSequence";

const form = { email: " Maya@Fernbrook.Example ", first_name: "Maya", last_name: "Okafor", company: "Fernbrook Outdoor Supply", phone: "555 0100", website: "fernbrook.example" };
const input = { campaignId: "camp-1", assignedUserId: "user-1", startOn: "2026-12-07", timezone: "America/Chicago", form, opportunityId: "opp-1" };

describe("defaultSequenceStart", () => {
  it("counts weekdays only", () => {
    expect(defaultSequenceStart("2026-11-30")).toBe("2026-12-07"); // Mon -> next Mon
    expect(defaultSequenceStart("2026-12-04")).toBe("2026-12-11"); // Fri -> next Fri
    expect(defaultSequenceStart("2026-12-05")).toBe("2026-12-11"); // Sat -> Fri
    expect(defaultSequenceStart("2026-11-30", 1)).toBe("2026-12-01");
  });

  it("uses the Cape Town calendar date", () => {
    expect(capeTownToday(new Date("2026-11-30T22:30:00Z"))).toBe("2026-12-01");
  });
});

describe("sequenceWebsite", () => {
  it("normalises to a public https URL or omits it", () => {
    expect(sequenceWebsite("fernbrook.example")).toBe("https://fernbrook.example/");
    expect(sequenceWebsite("http://fernbrook.example/shop")).toBe("https://fernbrook.example/shop");
    expect(sequenceWebsite("")).toBeUndefined();
    expect(sequenceWebsite("not a site")).toBeUndefined();
    expect(sequenceWebsite("localhost")).toBeUndefined();
    // Anything outreach-execute's publicHttps rejects is omitted, never sent.
    for (const bad of ["shop.local", "acme.test", "10.0.0.1", "acme.com:8080", "user:pw@acme.com", "acme.internal"]) expect(sequenceWebsite(bad)).toBeUndefined();
  });
});

describe("enrolPayload", () => {
  it("builds the outreach-execute enroll body with a normalised contact", () => {
    expect(enrolPayload(input)).toEqual({
      action: "enroll", campaign_id: "camp-1", assigned_user_id: "user-1", start_on: "2026-12-07", timezone: "America/Chicago",
      website: "https://fernbrook.example/",
      contact: { email: "maya@fernbrook.example", first_name: "Maya", last_name: "Okafor", company: "Fernbrook Outdoor Supply", phone: "555 0100" },
    });
    expect(enrolPayload({ ...input, form: { ...form, website: "" } })).not.toHaveProperty("website");
  });
});

describe("enrolLeadInSequence", () => {
  it("enrols, then links the enrolment to the lead's deal", async () => {
    const execute = vi.fn(async () => ({ enrollment_id: "enr-1" }));
    const linkOpportunity = vi.fn(async () => "active");
    await expect(enrolLeadInSequence({ execute, linkOpportunity, flagIntroTouches: vi.fn(async () => {}) }, input)).resolves.toEqual({ enrollmentId: "enr-1", alreadyEnrolled: false, status: "active" });
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ action: "enroll", campaign_id: "camp-1" }));
    expect(linkOpportunity).toHaveBeenCalledWith("enr-1", "opp-1");
  });

  it("reports an existing enrolment with its status and still links it", async () => {
    const linkOpportunity = vi.fn(async () => "completed");
    const result = await enrolLeadInSequence({ execute: async () => ({ enrollment_id: "enr-9", existing: true }), linkOpportunity, flagIntroTouches: vi.fn(async () => {}) }, input);
    expect(result).toEqual({ enrollmentId: "enr-9", alreadyEnrolled: true, status: "completed" });
    expect(linkOpportunity).toHaveBeenCalledWith("enr-9", "opp-1");
  });

  it("surfaces refusals (e.g. an opted-out address) and never links", async () => {
    const linkOpportunity = vi.fn(async () => "active");
    await expect(enrolLeadInSequence({ execute: async () => { throw new Error("This address has opted out"); }, linkOpportunity, flagIntroTouches: vi.fn(async () => {}) }, input)).rejects.toThrow("opted out");
    expect(linkOpportunity).not.toHaveBeenCalled();
  });

  it("refuses a missing start date or an unconfirmed enrolment", async () => {
    const deps = { execute: async () => ({}), linkOpportunity: async () => "active", flagIntroTouches: async () => {} };
    await expect(enrolLeadInSequence(deps, { ...input, startOn: "" })).rejects.toThrow(/start date/);
    await expect(enrolLeadInSequence(deps, input)).rejects.toThrow(/did not confirm/);
  });

  it("flags the sequence's own intro only when the intro was sent and the enrolment is new", async () => {
    const run = async (introSent: boolean, existing: boolean) => {
      const flagIntroTouches = vi.fn(async () => {});
      await enrolLeadInSequence({ execute: async () => ({ enrollment_id: "enr-1", existing }), linkOpportunity: async () => "active", flagIntroTouches }, { ...input, introSent });
      return flagIntroTouches.mock.calls.length;
    };
    expect(await run(true, false)).toBe(1);
    expect(await run(false, false)).toBe(0);
    expect(await run(true, true)).toBe(0);
  });
});

describe("intro-skip flag failure", () => {
  it("reports a flag failure without failing the enrolment", async () => {
    const result = await enrolLeadInSequence({ execute: async () => ({ enrollment_id: "enr-1" }), linkOpportunity: async () => "active", flagIntroTouches: async () => { throw new Error("rls"); } }, { ...input, introSent: true });
    expect(result).toEqual({ enrollmentId: "enr-1", alreadyEnrolled: false, status: "active", introSkipFailed: "rls" });
  });
});

describe("Lead Intake intro hand-off helpers", () => {
  it("auto-skips only the leading run of flagged pending touches", async () => {
    const { flaggedTouchesToSkip, LEAD_INTAKE_INTRO_NOTE } = await import("../../supabase/functions/_shared/outreach-policy");
    const t = (n: number, status: string, flagged = false) => ({ id: `t${n}`, touch_number: n, status, notes: flagged ? LEAD_INTAKE_INTRO_NOTE : "rep note" });
    // Touch 1 done -> touch 2 flagged is next: skip it, stop at touch 3.
    expect(flaggedTouchesToSkip([t(1, "completed"), t(2, "pending", true), t(3, "pending"), t(5, "pending", true)])).toEqual(["t2"]);
    // Touch 4 done -> touch 5 flagged is next.
    expect(flaggedTouchesToSkip([t(2, "skipped", true), t(3, "completed"), t(4, "completed"), t(5, "pending", true), t(6, "pending")])).toEqual(["t5"]);
    // A flagged touch that is not yet next is left alone.
    expect(flaggedTouchesToSkip([t(1, "pending"), t(2, "pending", true)])).toEqual([]);
    // Cancelled (stopped) sequences skip nothing.
    expect(flaggedTouchesToSkip([t(1, "completed"), t(2, "cancelled", true)])).toEqual([]);
  });

  it("routes intro replies and unsubscribes to the rep first, then sales@", async () => {
    const { repFirstReplyTo, listUnsubscribeAll } = await import("../../supabase/functions/_shared/outreach-compliance");
    expect(repFirstReplyTo("Jordan@MerchantHaus.io", "sales@merchanthaus.io")).toEqual(["jordan@merchanthaus.io", "sales@merchanthaus.io"]);
    expect(repFirstReplyTo("jordan@gmail.com", "sales@merchanthaus.io")).toEqual(["sales@merchanthaus.io"]);
    expect(repFirstReplyTo(null, "sales@merchanthaus.io")).toEqual(["sales@merchanthaus.io"]);
    expect(repFirstReplyTo("sales@merchanthaus.io", "sales@merchanthaus.io")).toEqual(["sales@merchanthaus.io"]);
    expect(listUnsubscribeAll(["jordan@merchanthaus.io", "sales@merchanthaus.io"])).toBe("<mailto:jordan@merchanthaus.io?subject=unsubscribe>, <mailto:sales@merchanthaus.io?subject=unsubscribe>");
  });
});
