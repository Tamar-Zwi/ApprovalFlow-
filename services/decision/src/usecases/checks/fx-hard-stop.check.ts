import type { PolicyViolation } from "../check-invoice.types.js";

const FX_HARD_STOP_THRESHOLD_USD = 1000;

export function checkFxHardStop(currency: string, totalUsd: number): PolicyViolation | null {
  if (currency === "USD") {
    return null;
  }

  if (totalUsd > FX_HARD_STOP_THRESHOLD_USD) {
    return {
      ruleId: "GLOBAL-FX",
      note: `Foreign-currency total converts to ~$${totalUsd.toFixed(2)} USD, over the $${FX_HARD_STOP_THRESHOLD_USD} FX hard-stop threshold.`,
    };
  }

  return null;
}
