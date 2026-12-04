import { describe, expect, it } from "vitest";
import { processingSubmissionType } from "./merchantApplicationService";

describe("processingSubmissionType", () => {
  it("preserves a processing-only application", () => {
    expect(processingSubmissionType("processing_only")).toBe("processing_only");
  });

  it("keeps the existing gateway-and-processing application type unchanged", () => {
    expect(processingSubmissionType("gateway_and_processing")).toBe("processing");
  });
});
