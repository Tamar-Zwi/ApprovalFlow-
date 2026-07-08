export interface AgentInvoiceInput {
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department?: string;
  lineItems?: { description: string; quantity: number; unitPrice: number }[];
  taxAmount?: number;
  receiptPresent?: boolean;
  attendees?: number;
  businessJustification?: string;
  clientName?: string;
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
