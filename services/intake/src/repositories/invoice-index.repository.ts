import { readState, saveState } from "./dapr-state.client.js";

const INVOICE_INDEX_KEY = "invoice-index";

type InvoiceIndex = string[];

export async function readInvoiceIndex(): Promise<string[]> {
  const value = await readState<InvoiceIndex>(INVOICE_INDEX_KEY);
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [];
}

export async function appendInvoiceToIndex(trackingId: string): Promise<void> {
  const existing = await readInvoiceIndex();
  if (existing.includes(trackingId)) {
    return;
  }

  await saveState(INVOICE_INDEX_KEY, [...existing, trackingId]);
}
