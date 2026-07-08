import type { FastifyInstance } from "fastify";
import { getHealthStatus } from "../usecases/get-health.usecase.js";

export function registerHealthController(app: FastifyInstance): void {
  app.get("/healthz", async () => getHealthStatus());
}
