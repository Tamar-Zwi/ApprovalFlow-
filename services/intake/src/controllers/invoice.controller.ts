import type { FastifyInstance } from "fastify";
import { submitInvoice, InvalidInvoiceError } from "../usecases/submit-invoice.usecase.js";
import { getInvoiceStatus } from "../usecases/get-invoice-status.usecase.js";
import { getDashboardInvoices } from "../usecases/get-dashboard-invoices.usecase.js";

export function registerInvoiceController(app: FastifyInstance): void {
  app.post("/invoices", async (request, reply) => {
    try {
      const { trackingId, status } = await submitInvoice(request.body as Record<string, unknown>);
        return reply.status(202).send({ trackingId, status });
    } catch (err) {
      if (err instanceof InvalidInvoiceError) {
        return reply.status(400).send({ error: err.message });
      }
      throw err;
    }
  });

  app.get("/invoices/:trackingId", async (request, reply) => {
    const { trackingId } = request.params as { trackingId: string };
    const record = await getInvoiceStatus(trackingId);

    if (!record) {
      return reply.status(404).send({ error: "Unknown trackingId" });
    }

    return record;
  });

  app.get("/dashboard", async () => {
    return getDashboardInvoices();
  });
}
