import type { AgentRecommendation } from "../repositories/llm/llm-provider.js";

export type RouteOutcome = "auto_approved" | "pending_review" | "rejected";

export interface RouteInvoiceInput {
  totalUsd: number;
  hardStop: boolean;
  agentRecommendation: AgentRecommendation;
  autonomyCeiling: number;
  autonomyConfidence: number;
}

export interface RouteInvoiceResult {
  outcome: RouteOutcome;
  reason: string;
}
