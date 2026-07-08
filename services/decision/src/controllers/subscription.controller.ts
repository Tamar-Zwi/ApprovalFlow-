import type { FastifyInstance } from "fastify";
import { INVOICE_SUBMITTED_TOPIC, type InvoiceSubmittedEventData } from "../usecases/invoice-submitted.event.js";
import { handleInvoiceSubmitted } from "../usecases/handle-invoice-submitted.usecase.js";

const PUBSUB_NAME = "pubsub";
const INVOICE_SUBMITTED_ROUTE = "/events/invoice-submitted";

interface CloudEventEnvelope<T> {
  data: T;
}

export function registerSubscriptionController(app: FastifyInstance): void {
  // Dapr delivers pub/sub events as CloudEvents, with this content type -
  // Fastify's built-in JSON parser only matches "application/json" by default.
  app.addContentTypeParser("application/cloudevents+json", { parseAs: "string" }, (_request, body, done) => {
    try {
      done(null, JSON.parse(body as string));
    } catch (err) {
      done(err as Error, undefined);
    }
  });

  app.get("/dapr/subscribe", async () => [
    {
      pubsubname: PUBSUB_NAME,
      topic: INVOICE_SUBMITTED_TOPIC,
      route: INVOICE_SUBMITTED_ROUTE,
    },
  ]);

  app.post(INVOICE_SUBMITTED_ROUTE, async (request, reply) => {
    const envelope = request.body as CloudEventEnvelope<InvoiceSubmittedEventData>;
    const event = envelope.data;

    request.log.info(
      { correlationId: event.correlationId, trackingId: event.trackingId },
      "Received invoice.submitted event",
    );

    const result = await handleInvoiceSubmitted(event);

    request.log.info(
      {
        correlationId: event.correlationId,
        trackingId: event.trackingId,
        hardStop: result.hardStop,
        violations: result.violations.map((violation) => violation.ruleId),
        outcome: result.outcome,
      },
      "Routing complete",
    );

    reply.status(200).send({ status: "SUCCESS" });
  });
}
