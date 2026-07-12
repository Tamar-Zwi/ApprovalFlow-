import { readInvoiceStatus, saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import { removeFromQueue } from "./review-queue.usecase.js";
import { publishEvent } from "../repositories/pubsub.repository.js";
import { DECISION_APPROVED_TOPIC, type DecisionEventPayload } from "./decision-events.js";
import type { InvoiceStatusRecord } from "./invoice-status.types.js";

export type ReviewAction = "approve" | "reject" | "request_info";

export class InvoiceNotFoundError extends Error {}
export class InvoiceNotPendingReviewError extends Error {}

async function publishApprovedSafely(payload: DecisionEventPayload): Promise<void> {
  try {
    await publishEvent(DECISION_APPROVED_TOPIC, payload);
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: "FAILED TO PUBLISH decision.approved (human review) - status was saved but payment will not be notified automatically",
        trackingId: payload.trackingId,
        correlationId: payload.correlationId,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}

export async function submitReviewDecision(
  trackingId: string,
  action: ReviewAction,
  reviewer: string,
): Promise<InvoiceStatusRecord> {
  const invoice = await readInvoiceStatus(trackingId);
  if (!invoice) {
    throw new InvoiceNotFoundError(`Invoice ${trackingId} not found.`);
  }

  if (invoice.status !== "pending_review") {
    throw new InvoiceNotPendingReviewError(
      `Invoice ${trackingId} is not pending review (current status: ${invoice.status}).`,
    );
  }

  const reviewedAt = new Date().toISOString();

  const outcomes = {
    approve: { status: "approved" as const, reason: `Approved by ${reviewer} via human review.` },
    reject: { status: "rejected" as const, reason: `Rejected by ${reviewer} via human review.` },
    request_info: { status: "info_requested" as const, reason: `Additional information requested by ${reviewer}.` },
  };
 
  const record: InvoiceStatusRecord = {
    ...invoice,
    status: outcomes[action].status,
    reason: outcomes[action].reason,
    reviewedBy: reviewer,
    reviewedAt,
  };
 
  await saveInvoiceStatus(trackingId, record);
  if (action !== "request_info") {
    await removeFromQueue(trackingId);
  }

  if (action === "approve") {
    await publishApprovedSafely({ trackingId, correlationId: invoice.correlationId });
  }

  return record;
}
