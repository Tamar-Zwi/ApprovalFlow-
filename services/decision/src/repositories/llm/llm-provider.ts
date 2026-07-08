export interface AgentInvoiceInput {
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
}

export interface AgentPolicyViolation {
  rule_id: string;
  note: string;
}

export type AgentRecommendationValue = "approve" | "reject";

export interface AgentRecommendation {
  recommendation: AgentRecommendationValue;
  confidence: number;
  policy_violations: AgentPolicyViolation[];
  reasoning: string;
}

export interface LlmProvider {
  getRecommendation(input: AgentInvoiceInput): Promise<AgentRecommendation>;
}
