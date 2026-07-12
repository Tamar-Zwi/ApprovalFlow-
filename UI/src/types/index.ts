export interface InvoiceSubmission {
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receiptPresent: boolean;
  attendees?: number;
  businessJustification?: string;
  clientName?: string;
}

export interface SubmissionResponse {
  trackingId: string;
  status: string;
}

export interface InvoiceStatus {
  status: string;
  reason?: string;
  agentReasoning?: string;
  correlationId?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface ReviewItem {
  id: string;
  trackingId: string;
  vendor: string;
  total: number;
  category: string;
  agentRecommendation?: string;
  confidence?: number;
  policyViolations?: Array<{ rule_id: string; note: string }>;
}

export interface ReviewDecision {
  action: 'approve' | 'reject' | 'request_info';
  reviewer: string;
}
