import type { PolicyViolation } from "../check-invoice.types.js";

export function checkKnownVendor(vendor: string, knownVendors: Set<string>): PolicyViolation | null {
  if (knownVendors.has(vendor)) {
    return null;
  }

  return {
    ruleId: "GLOBAL-VENDOR",
    note: `Vendor "${vendor}" is new/unknown and always requires human review.`,
  };
}
