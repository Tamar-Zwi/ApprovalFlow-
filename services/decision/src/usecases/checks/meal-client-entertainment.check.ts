import type { PolicyViolation } from "../check-invoice.types.js";

const CLIENT_ENTERTAINMENT_THRESHOLD_USD = 500;

export function checkMealClientEntertainment(
  category: string,
  totalUsd: number,
  businessJustification: string | undefined,
  clientName: string | undefined,
): PolicyViolation | null {
  if (category !== "meals" || totalUsd <= CLIENT_ENTERTAINMENT_THRESHOLD_USD) {
    return null;
  }

  if (businessJustification && clientName) {
    return null;
  }

  return {
    ruleId: "MEAL-02",
    note: `Client entertainment over $${CLIENT_ENTERTAINMENT_THRESHOLD_USD} requires both a business justification and a client name; at least one is missing.`,
  };
}
