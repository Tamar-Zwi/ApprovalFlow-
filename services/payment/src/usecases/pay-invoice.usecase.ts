import { claimForProcessing } from "../repositories/payment-idempotency.repository.js";
import { readInvoiceStatus, saveInvoiceStatus } from "../repositories/invoice-status.repository.js";
import { publishEvent } from "../repositories/pubsub.repository.js";
import { reserveBudget, releaseBudget, InsufficientBudgetError, BudgetNotFoundError } from "./reserve-budget.usecase.js";
import { executePayment } from "./execute-payment.usecase.js";
import { PAYMENT_COMPLETED_TOPIC, PAYMENT_FAILED_TOPIC, type PaymentEventPayload } from "./payment-events.js";
import type { DecisionApprovedEventData } from "./decision-approved.event.js";

async function publishSafely(topic: string, payload: PaymentEventPayload): Promise<void> {
  try {
    await publishEvent(topic, payload);
  } catch (err) {
    console.error(
      JSON.stringify({
        level: "error",
        msg: `FAILED TO PUBLISH ${topic} - status was saved but no downstream service will be notified automatically`,
        trackingId: payload.trackingId,
        correlationId: payload.correlationId,
        error: err instanceof Error ? err.message : String(err),
      }),
    );
  }
}

export async function payInvoice(event: DecisionApprovedEventData): Promise<void> {
  const claimed = await claimForProcessing(event.trackingId);
  if (!claimed) {
    console.log(
      JSON.stringify({
        level: "info",
        msg: "Duplicate decision.approved delivery ignored - already processed",
        trackingId: event.trackingId,
        correlationId: event.correlationId,
      }),
    );
    return;
  }

  const invoice = await readInvoiceStatus(event.trackingId);
  if (!invoice) {
    throw new Error(`Invoice ${event.trackingId} not found in state store - cannot process payment.`);
  }

  const payload: PaymentEventPayload = { trackingId: event.trackingId, correlationId: event.correlationId };

  try {
    await reserveBudget(invoice.department, invoice.total);
  } catch (err) {
    if (err instanceof InsufficientBudgetError) {
      await saveInvoiceStatus(event.trackingId, {
        ...invoice,
        status: "pending_review",
        reason: err.message,
      });
      return;
    }
    if (err instanceof BudgetNotFoundError) {
      await saveInvoiceStatus(event.trackingId, {
        ...invoice,
        status: "payment_failed",
        reason: "Unknown department",
        error: "Unknown department",
      });
      await publishSafely(PAYMENT_FAILED_TOPIC, payload);
      return;
    }
    throw err;
  }
 
  await saveInvoiceStatus(event.trackingId, {
    ...invoice,
    status: "paying",
    reason: "Payment is in progress.",
  });
  const paymentResult = executePayment(invoice.invoiceNumber);

  if (paymentResult.success) {
    await saveInvoiceStatus(event.trackingId, {
      ...invoice,
      status: "paid",
      reason: "Payment completed successfully.",
    });
    await publishSafely(PAYMENT_COMPLETED_TOPIC, payload);
    return;
  }

  await releaseBudget(invoice.department, invoice.total);
  await saveInvoiceStatus(event.trackingId, {
    ...invoice,
    status: "payment_failed",
    reason: "Simulated payment failure; the budget reservation was released.",
  });
  await publishSafely(PAYMENT_FAILED_TOPIC, payload);
}
