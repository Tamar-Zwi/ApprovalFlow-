import { saveState, readState } from "./dapr-state.client.js";

interface IdempotencyRecord {
  trackingId: string;
}

function idempotencyKey(vendor: string, invoiceNumber: string, total: number): string {
  return `idem:${vendor}|${invoiceNumber}|${total}`;
}

export async function findOriginalTrackingId(
  vendor: string,
  invoiceNumber: string,
  total: number,
): Promise<string | null> {
  const record = await readState<IdempotencyRecord>(idempotencyKey(vendor, invoiceNumber, total));
  return record?.trackingId ?? null;
}

export async function saveIdempotencyRecord(
  vendor: string,
  invoiceNumber: string,
  total: number,
  trackingId: string,
): Promise<void> {
  await saveState(idempotencyKey(vendor, invoiceNumber, total), { trackingId });
}
