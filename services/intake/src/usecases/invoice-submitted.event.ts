export const INVOICE_SUBMITTED_TOPIC = "invoice.submitted";

export interface InvoiceSubmittedEvent {
  trackingId: string;
  correlationId: string;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
}
