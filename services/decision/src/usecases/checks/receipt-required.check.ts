import type { PolicyViolation } from "../check-invoice.types.js";

const RECEIPT_REQUIRED_THRESHOLD_USD = 25;

export function checkReceiptRequired(totalUsd: number, receiptPresent: boolean | undefined): PolicyViolation | null {
  if (totalUsd <= RECEIPT_REQUIRED_THRESHOLD_USD) {
    return null;
  }

  if (receiptPresent === true) {
    return null;
  }

  return {
    ruleId: "GLOBAL-RECEIPT",
    note: `Total ($${totalUsd.toFixed(2)}) exceeds $${RECEIPT_REQUIRED_THRESHOLD_USD} and no receipt was provided.`,
  };
}
