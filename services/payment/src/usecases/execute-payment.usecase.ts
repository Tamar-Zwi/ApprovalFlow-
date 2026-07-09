// Real invoiceNumber of fixture INV-1012 in sample-invoices.json - the
// designated "payment must fail" case for testing the compensation path.
const FORCED_FAILURE_INVOICE_NUMBER = "RS-90021";

export interface PaymentResult {
  success: boolean;
}

export function executePayment(invoiceNumber: string): PaymentResult {
  return { success: invoiceNumber !== FORCED_FAILURE_INVOICE_NUMBER };
}
