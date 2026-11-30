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
    await expect(enrolLeadInSequence({ execute, linkOpportunity }, input)).resolves.toEqual({ enrollmentId: "enr-1", alreadyEnrolled: false, status: "active" });
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ action: "enroll", campaign_id: "camp-1" }));
    expect(linkOpportunity).toHaveBeenCalledWith("enr-1", "opp-1");
  });

  it("reports an existing enrolment with its status and still links it", async () => {
    const linkOpportunity = vi.fn(async () => "completed");
    const result = await enrolLeadInSequence({ execute: async () => ({ enrollment_id: "enr-9", existing: true }), linkOpportunity }, input);
    expect(result).toEqual({ enrollmentId: "enr-9", alreadyEnrolled: true, status: "completed" });
    expect(linkOpportunity).toHaveBeenCalledWith("enr-9", "opp-1");
  });

  it("surfaces refusals (e.g. an opted-out address) and never links", async () => {
    const linkOpportunity = vi.fn(async () => "active");
    await expect(enrolLeadInSequence({ execute: async () => { throw new Error("This address has opted out"); }, linkOpportunity }, input)).rejects.toThrow("opted out");
    expect(linkOpportunity).not.toHaveBeenCalled();
  });

  it("refuses a missing start date or an unconfirmed enrolment", async () => {
    const deps = { execute: async () => ({}), linkOpportunity: async () => "active" };
    await expect(enrolLeadInSequence(deps, { ...input, startOn: "" })).rejects.toThrow(/start date/);
    await expect(enrolLeadInSequence(deps, input)).rejects.toThrow(/did not confirm/);
  });
});
