export type InvoiceStatus =
  | "received"
  | "checking"
  | "pending_review"
  | "auto_approved"
  | "paying"
  | "paid"
  | "payment_failed"
  | "rejected"
  | "duplicate"
  | "needs_info";

export interface PolicyViolation {
  ruleId: string;
  note: string;
}

export interface InvoiceStatusRecord {
  trackingId: string;
  correlationId: string;
  status: InvoiceStatus;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt: string;
  reason?: string;
  policyViolations?: PolicyViolation[];
  hardStop?: boolean;
  agentRecommendation?: string;
  agentConfidence?: number;
  agentReasoning?: string;
}
