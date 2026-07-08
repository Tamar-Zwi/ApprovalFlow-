import { readInvoiceStatus } from "../repositories/invoice-status.repository.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

export async function getInvoiceStatus(trackingId: string): Promise<InvoiceStatusRecord | null> {
  return readInvoiceStatus(trackingId);
}
