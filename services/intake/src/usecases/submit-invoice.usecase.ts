import { randomUUID } from "node:crypto";
import { saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

const REQUIRED_FIELDS = ["vendor", "invoiceNumber", "total", "currency", "category", "department"] as const;

export type SubmitInvoiceInput = Record<string, unknown>;

export class InvalidInvoiceError extends Error {
  constructor(public readonly missingFields: string[]) {
    super(`Missing required field(s): ${missingFields.join(", ")}`);
  }
}

function findMissingFields(input: SubmitInvoiceInput): string[] {
  return REQUIRED_FIELDS.filter((field) => {
    const value = input[field];
    return value === undefined || value === null || value === "";
  });
}

export async function submitInvoice(input: SubmitInvoiceInput): Promise<{ trackingId: string }> {
  const missingFields = findMissingFields(input);
  if (missingFields.length > 0) {
    throw new InvalidInvoiceError(missingFields);
  }

  const trackingId = randomUUID();
  const correlationId = randomUUID();

  const record: InvoiceStatusRecord = {
    trackingId,
    correlationId,
    status: "received",
    vendor: input.vendor as string,
    invoiceNumber: input.invoiceNumber as string,
    total: input.total as number,
    currency: input.currency as string,
    category: input.category as string,
    department: input.department as string,
    receivedAt: new Date().toISOString(),
  };

  await saveInvoiceStatus(trackingId, record);

  return { trackingId };
}
