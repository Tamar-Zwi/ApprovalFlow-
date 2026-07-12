import type { PolicyViolation } from "./check-invoice.types.js";

export type InvoiceStatus =
  | "received"
  | "checking"
  | "pending_review"
  | "approved"
  | "auto_approved"
  | "paying"
  | "paid"
  | "payment_failed"
  | "rejected"
  | "duplicate"
  | "info_requested";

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
  reviewedBy?: string;
  reviewedAt?: string;
}
