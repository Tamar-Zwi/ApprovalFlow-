import type { FastifyInstance } from "fastify";
import { handlePaymentEvent } from "../usecases/handle-payment-event.usecase.js";

const PUBSUB_NAME = "pubsub";
const PAYMENT_COMPLETED_TOPIC = "payment.completed";
const PAYMENT_FAILED_TOPIC = "payment.failed";
const PAYMENT_COMPLETED_ROUTE = "/events/payment-completed";
const PAYMENT_FAILED_ROUTE = "/events/payment-failed";

interface CloudEventEnvelope<T> {
  data: T;
}

interface PaymentEventData {
  trackingId: string;
  correlationId: string;
}

export function registerSubscriptionController(app: FastifyInstance): void {
  app.addContentTypeParser("application/cloudevents+json", { parseAs: "string" }, (_request, body, done) => {
    try {
      done(null, JSON.parse(body as string));
    } catch (err) {
      done(err as Error, undefined);
    }
  });

  app.get("/dapr/subscribe", async () => [
    { pubsubname: PUBSUB_NAME, topic: PAYMENT_COMPLETED_TOPIC, route: PAYMENT_COMPLETED_ROUTE },
    { pubsubname: PUBSUB_NAME, topic: PAYMENT_FAILED_TOPIC, route: PAYMENT_FAILED_ROUTE },
  ]);

  app.post(PAYMENT_COMPLETED_ROUTE, async (request, reply) => {
    const event = (request.body as CloudEventEnvelope<PaymentEventData>).data;
    request.log.info(
      { correlationId: event.correlationId, trackingId: event.trackingId },
      "Received payment.completed event",
    );
    await handlePaymentEvent(event.trackingId, "paid", "Payment completed successfully.");
    reply.status(200).send({ status: "SUCCESS" });
  });

  app.post(PAYMENT_FAILED_ROUTE, async (request, reply) => {
    const event = (request.body as CloudEventEnvelope<PaymentEventData>).data;
    request.log.info(
      { correlationId: event.correlationId, trackingId: event.trackingId },
      "Received payment.failed event",
    );
    await handlePaymentEvent(event.trackingId, "payment_failed", "Payment failed; the budget reservation was released.");
    reply.status(200).send({ status: "SUCCESS" });
  });
}
