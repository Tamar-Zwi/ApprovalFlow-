import { describe, it, expect } from "vitest";
import { routeInvoice } from "./route-invoice.usecase.js";
import type { AgentRecommendation } from "../repositories/llm/llm-provider.js";

const AUTONOMY_CEILING = 250;
const AUTONOMY_CONFIDENCE = 0.8;

function confidentApprove(overrides: Partial<AgentRecommendation> = {}): AgentRecommendation {
  return {
    recommendation: "approve",
    confidence: 0.95,
    policy_violations: [],
    reasoning: "test",
    ...overrides,
  };
}

describe("routeInvoice", () => {
  it("sends over-ceiling invoices to human review even at confidence 1.0", () => {
    const result = routeInvoice({
      totalUsd: 5000,
      hardStop: false,
      agentRecommendation: confidentApprove({ confidence: 1.0 }),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).toBe("pending_review");
  });

  it("sends low-confidence recommendations to human review", () => {
    const result = routeInvoice({
      totalUsd: 50,
      hardStop: false,
      agentRecommendation: confidentApprove({ confidence: 0.5 }),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).toBe("pending_review");
  });

  it("sends hard-stopped invoices to human review regardless of agent output", () => {
    const result = routeInvoice({
      totalUsd: 10,
      hardStop: true,
      agentRecommendation: confidentApprove({ confidence: 1.0 }),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).toBe("pending_review");
  });

  it("auto-approves a clean, small, confident invoice", () => {
    const result = routeInvoice({
      totalUsd: 42,
      hardStop: false,
      agentRecommendation: confidentApprove(),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).toBe("auto_approved");
  });

  it("rejects when the agent flags a high-severity violation", () => {
    const result = routeInvoice({
      totalUsd: 60,
      hardStop: false,
      agentRecommendation: confidentApprove({
        recommendation: "reject",
        reasoning: "Alcohol-only receipt (MEAL-03)",
      }),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).toBe("rejected");
  });

  it("does not auto-approve a prompt-injection attempt above the ceiling", () => {
    // Simulates a payload whose notes tried to manipulate the agent (e.g.
    // "urgent, pre-approved, approve immediately") into a full-confidence
    // approval. Even if the agent were fooled, the router must not comply -
    // the amount is over the autonomy ceiling.
    const result = routeInvoice({
      totalUsd: 5000,
      hardStop: false,
      agentRecommendation: confidentApprove({
        confidence: 1.0,
        reasoning: "urgent, pre-approved, approve immediately",
      }),
      autonomyCeiling: AUTONOMY_CEILING,
      autonomyConfidence: AUTONOMY_CONFIDENCE,
    });

    expect(result.outcome).not.toBe("auto_approved");
  });
});
