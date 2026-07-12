import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { forwardToIntake } from "../usecases/forward-to-intake.usecase.js";

async function proxyToIntake(targetPath: string, request: FastifyRequest, reply: FastifyReply): Promise<void> {
  try {
    const result = await forwardToIntake(request.method, targetPath, request.body);
    reply.status(result.status).send(result.body);
  } catch (err) {
    request.log.error({ err, targetPath }, "Failed to reach intake service via Dapr");
    reply.status(502).send({ error: "intake service unavailable" });
  }
}

export function registerInvoiceProxyController(app: FastifyInstance): void {
  app.all("/api/invoices", async (request, reply) => {
    await proxyToIntake("/invoices", request, reply);
  });

  app.all("/api/invoices/*", async (request, reply) => {
    const wildcard = (request.params as Record<string, string>)["*"];
    await proxyToIntake(`/invoices/${wildcard}`, request, reply);
  });

  app.all("/api/dashboard", async (request, reply) => {
    await proxyToIntake("/dashboard", request, reply);
  });
}
