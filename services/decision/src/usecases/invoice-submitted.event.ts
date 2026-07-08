export const INVOICE_SUBMITTED_TOPIC = "invoice.submitted";

export interface InvoiceSubmittedEventData {
  trackingId: string;
  correlationId: string;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt: string;
  lineItems?: { description: string; quantity: number; unitPrice: number }[];
  taxAmount?: number;
  receiptPresent?: boolean;
  attendees?: number;
  businessJustification?: string;
  clientName?: string;
}
