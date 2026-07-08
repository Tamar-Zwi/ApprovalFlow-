import { StubLlmProvider } from "./stub-llm-provider.js";
import type { LlmProvider } from "./llm-provider.js";

// Only the stub exists today. The real provider (config-selected via
// LLM_PROVIDER) is added in the next step behind this same seam.
export function getLlmProvider(): LlmProvider {
  return new StubLlmProvider();
}
