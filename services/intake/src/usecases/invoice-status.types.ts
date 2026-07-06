export interface InvoiceStatusRecord {
  trackingId: string;
  correlationId: string;
  status: "received";
  vendor: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  category: string;
  department: string;
  receivedAt: string;
}
