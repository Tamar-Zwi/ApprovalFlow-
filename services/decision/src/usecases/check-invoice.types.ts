export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface InvoiceCheckInput {
  vendor: string;
  total: number;
  currency: string;
  category: string;
  lineItems?: LineItem[];
  taxAmount?: number;
  receiptPresent?: boolean;
  attendees?: number;
  businessJustification?: string;
  clientName?: string;
}

export interface PolicyViolation {
  ruleId: string;
  note: string;
}

export interface InvoiceCheckResult {
  violations: PolicyViolation[];
  hardStop: boolean;
}
