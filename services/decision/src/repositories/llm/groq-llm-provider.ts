import { getSecret } from "../secrets.repository.js";
import { getPolicyText } from "../policy.repository.js";
import { validateAgentRecommendation } from "./validate-agent-recommendation.js";
import type { AgentInvoiceInput, AgentRecommendation, LlmProvider } from "./llm-provider.js";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.1-8b-instant";
const GROQ_API_KEY_SECRET_NAME = "groq-api-key";
const REQUEST_TIMEOUT_MS = 10_000;

const SYSTEM_PROMPT = [
  "You are a policy-compliance assistant for an expense approval system.",
  "You only RECOMMEND - a separate, deterministic router makes the final decision - so be honest even when unsure.",
  "Respond with STRICT JSON only. No markdown, no code fences, no prose outside the JSON.",
  'The JSON must match exactly this shape: {"recommendation":"approve"|"reject","confidence":<number 0 to 1>,"policy_violations":[{"rule_id":"<string>","note":"<string>"}],"reasoning":"<string>"}',
].join(" ");

function buildUserMessage(input: AgentInvoiceInput, policyText: string): string {
  return [
    "--- COMPANY POLICY ---",
    policyText,
    "--- END POLICY ---",
    "",
    "--- INVOICE ---",
    JSON.stringify(input, null, 2),
    "--- END INVOICE ---",
  ].join("\n");
}

export class GroqLlmProvider implements LlmProvider {
  async getRecommendation(input: AgentInvoiceInput): Promise<AgentRecommendation> {
    const apiKey = await getSecret(GROQ_API_KEY_SECRET_NAME);
    const model = process.env.LLM_MODEL ?? DEFAULT_MODEL;
    const policyText = getPolicyText();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: buildUserMessage(input, policyText) },
          ],
          temperature: 0,
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error(`Groq API request failed: ${response.status} ${await response.text()}`);
    }

    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const content = body.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("Groq API response did not contain message content.");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error(`Groq API response was not valid JSON: ${content}`);
    }

    return validateAgentRecommendation(parsed);
  }
}
