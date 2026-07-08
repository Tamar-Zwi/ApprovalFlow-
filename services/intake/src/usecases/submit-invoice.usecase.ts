import { randomUUID } from "node:crypto";
import { saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import { findOriginalTrackingId, saveIdempotencyRecord } from "../repositories/idempotency.repository.js";
import { publishEvent } from "../repositories/pubsub.repository.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";
import { INVOICE_SUBMITTED_TOPIC, type InvoiceSubmittedEvent } from "./invoice-submitted.event.js";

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

  const vendor = input.vendor as string;
  const invoiceNumber = input.invoiceNumber as string;
  const total = input.total as number;
  const currency = input.currency as string;
  const category = input.category as string;
  const department = input.department as string;

  const trackingId = randomUUID();
  const correlationId = randomUUID();
  const receivedAt = new Date().toISOString();

  const originalTrackingId = await findOriginalTrackingId(vendor, invoiceNumber, total);

  if (originalTrackingId) {
    const duplicateRecord: InvoiceStatusRecord = {
      trackingId,
      correlationId,
      status: "duplicate",
      vendor,
      invoiceNumber,
      total,
      currency,
      category,
      department,
      receivedAt,
      reason: `This looks like a duplicate of invoice ${originalTrackingId} (same vendor, invoice number, and total). No new payment will be made.`,
      duplicateOfTrackingId: originalTrackingId,
    };

    await saveInvoiceStatus(trackingId, duplicateRecord);
    return { trackingId };
  }

  const record: InvoiceStatusRecord = {
    trackingId,
    correlationId,
    status: "received",
    vendor,
    invoiceNumber,
    total,
    currency,
    category,
    department,
    receivedAt,
  };

  await saveInvoiceStatus(trackingId, record);
  await saveIdempotencyRecord(vendor, invoiceNumber, total, trackingId);

  const event: InvoiceSubmittedEvent = {
    trackingId,
    correlationId,
    vendor,
    invoiceNumber,
    total,
    currency,
    category,
    department,
  };

  try {
    await publishEvent(INVOICE_SUBMITTED_TOPIC, event);
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: "FAILED TO PUBLISH invoice.submitted - invoice was saved but no downstream service will be notified automatically",
        trackingId,
        correlationId,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }

  return { trackingId };
}
