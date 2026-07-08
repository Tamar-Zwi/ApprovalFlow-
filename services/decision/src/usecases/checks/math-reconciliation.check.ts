import type { LineItem, PolicyViolation } from "../check-invoice.types.js";

const EPSILON = 0.01;

export function checkMathReconciliation(
  total: number,
  lineItems: LineItem[] | undefined,
  taxAmount: number | undefined,
): PolicyViolation | null {
  if (!lineItems || lineItems.length === 0) {
    return null;
  }

  const lineItemsTotal = lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const expectedTotal = lineItemsTotal + (taxAmount ?? 0);

  if (Math.abs(expectedTotal - total) > EPSILON) {
    return {
      ruleId: "GLOBAL-MATH",
      note: `Line items + tax (${expectedTotal.toFixed(2)}) do not reconcile with total (${total.toFixed(2)}).`,
    };
  }

  return null;
}
