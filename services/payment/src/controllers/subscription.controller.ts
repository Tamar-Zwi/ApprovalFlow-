import type { FastifyInstance } from "fastify";
import { DECISION_APPROVED_TOPIC, type DecisionApprovedEventData } from "../usecases/decision-approved.event.js";
import { payInvoice } from "../usecases/pay-invoice.usecase.js";

const PUBSUB_NAME = "pubsub";
const DECISION_APPROVED_ROUTE = "/events/decision-approved";

interface CloudEventEnvelope<T> {
  data: T;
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
    { pubsubname: PUBSUB_NAME, topic: DECISION_APPROVED_TOPIC, route: DECISION_APPROVED_ROUTE },
  ]);

  app.post(DECISION_APPROVED_ROUTE, async (request, reply) => {
    const envelope = request.body as CloudEventEnvelope<DecisionApprovedEventData>;
    const event = envelope.data;

    request.log.info(
      { correlationId: event.correlationId, trackingId: event.trackingId },
      "Received decision.approved event",
    );

    await payInvoice(event);

    request.log.info(
      { correlationId: event.correlationId, trackingId: event.trackingId },
      "Payment processing complete",
    );

    reply.status(200).send({ status: "SUCCESS" });
  });
}
