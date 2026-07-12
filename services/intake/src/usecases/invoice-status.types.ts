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

export interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

// Not validated at intake - decision uses whichever of these are present.
export interface OptionalInvoiceDetails {
  lineItems?: LineItem[];
  taxAmount?: number;
  receiptPresent?: boolean;
  attendees?: number;
  businessJustification?: string;
  clientName?: string;
}

export interface InvoiceStatusRecord extends OptionalInvoiceDetails {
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
  duplicateOfTrackingId?: string;
}
