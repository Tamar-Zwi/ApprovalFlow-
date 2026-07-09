import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { forwardToDecision } from "../usecases/forward-to-decision.usecase.js";

async function proxyToDecision(targetPath: string, request: FastifyRequest, reply: FastifyReply): Promise<void> {
  try {
    const result = await forwardToDecision(request.method, targetPath, request.body);
    reply.status(result.status).send(result.body);
  } catch (err) {
    request.log.error({ err, targetPath }, "Failed to reach decision service via Dapr");
    reply.status(502).send({ error: "decision service unavailable" });
  }
}

export function registerReviewProxyController(app: FastifyInstance): void {
  app.all("/api/review/queue", async (request, reply) => {
    await proxyToDecision("/review/queue", request, reply);
  });

  app.all("/api/review/*", async (request, reply) => {
    const wildcard = (request.params as Record<string, string>)["*"];
    await proxyToDecision(`/review/${wildcard}`, request, reply);
  });
}
