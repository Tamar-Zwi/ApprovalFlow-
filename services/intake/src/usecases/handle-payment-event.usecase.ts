import { readInvoiceStatus, saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import type { InvoiceStatus } from "./invoice-status.types.js";

export async function handlePaymentEvent(
  trackingId: string,
  expectedStatus: InvoiceStatus,
  fallbackReason: string,
): Promise<void> {
  const record = await readInvoiceStatus(trackingId);
  if (!record) {
    throw new Error(`Invoice ${trackingId} not found - cannot confirm status after a payment event.`);
  }

  if (record.status === expectedStatus) {
    // payment already wrote this status directly (shared state store) - nothing to do.
    return;
  }

  // Safety net: payment's own write may not have landed yet - apply it here.
  await saveInvoiceStatus(trackingId, { ...record, status: expectedStatus, reason: fallbackReason });
}
