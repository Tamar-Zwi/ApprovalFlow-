import { describe, it, expect } from "vitest";
import { validateAgentRecommendation, InvalidAgentResponseError } from "./validate-agent-recommendation.js";

describe("validateAgentRecommendation", () => {
  it("accepts a well-formed response", () => {
    const result = validateAgentRecommendation({
      recommendation: "approve",
      confidence: 0.9,
      policy_violations: [{ rule_id: "GLOBAL-VENDOR", note: "test" }],
      reasoning: "looks fine",
    });

    expect(result.recommendation).toBe("approve");
    expect(result.confidence).toBe(0.9);
  });

  it("rejects a non-object response", () => {
    expect(() => validateAgentRecommendation("not json")).toThrow(InvalidAgentResponseError);
  });

  it("rejects an invalid recommendation value", () => {
    expect(() =>
      validateAgentRecommendation({ recommendation: "maybe", confidence: 0.5, policy_violations: [], reasoning: "x" }),
    ).toThrow(InvalidAgentResponseError);
  });

  it("rejects an out-of-range confidence", () => {
    expect(() =>
      validateAgentRecommendation({ recommendation: "approve", confidence: 1.5, policy_violations: [], reasoning: "x" }),
    ).toThrow(InvalidAgentResponseError);
  });

  it("rejects a malformed policy_violations entry", () => {
    expect(() =>
      validateAgentRecommendation({
        recommendation: "approve",
        confidence: 0.5,
        policy_violations: [{ rule_id: "X" }],
        reasoning: "x",
      }),
    ).toThrow(InvalidAgentResponseError);
  });

  it("rejects empty reasoning", () => {
    expect(() =>
      validateAgentRecommendation({ recommendation: "approve", confidence: 0.5, policy_violations: [], reasoning: "" }),
    ).toThrow(InvalidAgentResponseError);
  });
});
