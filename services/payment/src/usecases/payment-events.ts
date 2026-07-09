export const PAYMENT_COMPLETED_TOPIC = "payment.completed";
export const PAYMENT_FAILED_TOPIC = "payment.failed";

export interface PaymentEventPayload {
  trackingId: string;
  correlationId: string;
}
