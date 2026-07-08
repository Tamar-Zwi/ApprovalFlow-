import type { AgentRecommendation, LlmProvider } from "./llm-provider.js";

export class StubLlmProvider implements LlmProvider {
  async getRecommendation(): Promise<AgentRecommendation> {
    return {
      recommendation: "approve",
      confidence: 0.95,
      policy_violations: [],
      reasoning: "stub",
    };
  }
}
