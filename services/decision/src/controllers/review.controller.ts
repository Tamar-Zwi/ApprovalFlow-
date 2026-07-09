import type { FastifyInstance } from "fastify";
import { getReviewQueue } from "../usecases/get-review-queue.usecase.js";
import {
  submitReviewDecision,
  InvoiceNotFoundError,
  InvoiceNotPendingReviewError,
  type ReviewAction,
} from "../usecases/submit-review-decision.usecase.js";

const VALID_ACTIONS: ReviewAction[] = ["approve", "reject", "request_info"];

interface ReviewDecisionBody {
  action: ReviewAction;
  reviewer: string;
}

export function registerReviewController(app: FastifyInstance): void {
  app.get("/review/queue", async () => getReviewQueue());

  app.post("/review/:trackingId/decision", async (request, reply) => {
    const { trackingId } = request.params as { trackingId: string };
    const { action, reviewer } = (request.body ?? {}) as Partial<ReviewDecisionBody>;

    if (!action || !VALID_ACTIONS.includes(action)) {
      return reply.status(400).send({ error: `Invalid action: ${String(action)}` });
    }
    if (!reviewer) {
      return reply.status(400).send({ error: "reviewer is required" });
    }

    try {
      const record = await submitReviewDecision(trackingId, action, reviewer);
      return reply.status(200).send(record);
    } catch (err) {
      if (err instanceof InvoiceNotFoundError) {
        return reply.status(404).send({ error: err.message });
      }
      if (err instanceof InvoiceNotPendingReviewError) {
        return reply.status(409).send({ error: err.message });
      }
      throw err;
    }
  });
}
