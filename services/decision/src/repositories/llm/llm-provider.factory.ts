import { StubLlmProvider } from "./stub-llm-provider.js";
import { GroqLlmProvider } from "./groq-llm-provider.js";
import type { LlmProvider } from "./llm-provider.js";

export function getLlmProvider(): LlmProvider {
  const provider = process.env.LLM_PROVIDER ?? "stub";

  if (provider === "groq") {
    return new GroqLlmProvider();
  }

  return new StubLlmProvider();
}
