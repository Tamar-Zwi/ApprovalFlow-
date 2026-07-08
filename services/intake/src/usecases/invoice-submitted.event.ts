import type { OptionalInvoiceDetails } from "./invoice-status.types.js";

export const INVOICE_SUBMITTED_TOPIC = "invoice.submitted";

export interface InvoiceSubmittedEvent extends OptionalInvoiceDetails {
  trackingId: string;
  correlationId: string;
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt: string;
}
