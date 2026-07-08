import { saveState, readState } from "./dapr-state.client.js";
import type { InvoiceStatusRecord } from "../usecases/invoice-status.types.js";

export async function saveInvoiceStatus(trackingId: string, record: InvoiceStatusRecord): Promise<void> {
  await saveState(trackingId, record);
}

export async function readInvoiceStatus(trackingId: string): Promise<InvoiceStatusRecord | null> {
  return readState<InvoiceStatusRecord>(trackingId);
}
