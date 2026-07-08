import type { AgentRecommendation, AgentRecommendationValue } from "./llm-provider.js";

export class InvalidAgentResponseError extends Error {}

function isRecommendationValue(value: unknown): value is AgentRecommendationValue {
  return value === "approve" || value === "reject";
}

function isValidViolation(value: unknown): value is { rule_id: string; note: string } {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return typeof candidate.rule_id === "string" && typeof candidate.note === "string";
}

export function validateAgentRecommendation(raw: unknown): AgentRecommendation {
  if (typeof raw !== "object" || raw === null) {
    throw new InvalidAgentResponseError("Agent response is not a JSON object.");
  }

  const candidate = raw as Record<string, unknown>;

  if (!isRecommendationValue(candidate.recommendation)) {
    throw new InvalidAgentResponseError(`Invalid "recommendation" value: ${JSON.stringify(candidate.recommendation)}`);
  }

  if (typeof candidate.confidence !== "number" || candidate.confidence < 0 || candidate.confidence > 1) {
    throw new InvalidAgentResponseError(`Invalid "confidence" value: ${JSON.stringify(candidate.confidence)}`);
  }

  if (!Array.isArray(candidate.policy_violations) || !candidate.policy_violations.every(isValidViolation)) {
    throw new InvalidAgentResponseError(`Invalid "policy_violations" value: ${JSON.stringify(candidate.policy_violations)}`);
  }

  if (typeof candidate.reasoning !== "string" || candidate.reasoning.trim() === "") {
    throw new InvalidAgentResponseError(`Invalid "reasoning" value: ${JSON.stringify(candidate.reasoning)}`);
  }

  return {
    recommendation: candidate.recommendation,
    confidence: candidate.confidence,
    policy_violations: candidate.policy_violations,
    reasoning: candidate.reasoning,
  };
}
