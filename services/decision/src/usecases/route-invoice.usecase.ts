import type { RouteInvoiceInput, RouteInvoiceResult } from "./route-invoice.types.js";

export function routeInvoice(input: RouteInvoiceInput): RouteInvoiceResult {
  const { totalUsd, hardStop, agentRecommendation, autonomyCeiling, autonomyConfidence } = input;

  if (hardStop) {
    return {
      outcome: "pending_review",
      reason: "One or more deterministic policy checks require human review.",
    };
  }

  if (totalUsd > autonomyCeiling) {
    return {
      outcome: "pending_review",
      reason: `Amount ($${totalUsd.toFixed(2)}) exceeds the autonomy ceiling ($${autonomyCeiling.toFixed(2)}); human approval is required regardless of agent confidence.`,
    };
  }

  if (agentRecommendation.confidence < autonomyConfidence) {
    return {
      outcome: "pending_review",
      reason: `Agent confidence (${agentRecommendation.confidence.toFixed(2)}) is below the required threshold (${autonomyConfidence.toFixed(2)}).`,
    };
  }

  if (agentRecommendation.recommendation === "reject") {
    return {
      outcome: "rejected",
      reason: agentRecommendation.reasoning || "Agent flagged a high-severity policy violation.",
    };
  }

  return {
    outcome: "auto_approved",
    reason: "Amount is within the autonomy ceiling, agent confidence is sufficient, and no policy hard stops fired.",
  };
}
