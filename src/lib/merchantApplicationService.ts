export type PublicProcessingService = "processing_only" | "gateway_and_processing";

/** Preserve processing-only intent while keeping existing combined applications compatible. */
export function processingSubmissionType(
  serviceType: PublicProcessingService | null,
): "processing_only" | "processing" {
  return serviceType === "processing_only" ? "processing_only" : "processing";
}
