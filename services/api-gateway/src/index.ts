import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import { registerHealthController } from "./controllers/health.controller.js";
import { registerInvoiceProxyController } from "./controllers/invoice-proxy.controller.js";
import { registerReviewProxyController } from "./controllers/review-proxy.controller.js";

const port = Number(process.env.API_GATEWAY_PORT ?? 3000);
const rateLimitMax = Number(process.env.RATE_LIMIT_MAX ?? 60);

const app = Fastify({ logger: true });

await app.register(rateLimit, {
  max: rateLimitMax,
  timeWindow: "1 minute",
});

registerHealthController(app);
registerInvoiceProxyController(app);
registerReviewProxyController(app);

app
  .listen({ port, host: "0.0.0.0" })
  .then(() => {
    app.log.info(`SERVER IS RUNNING ON PORT ${port} - http://localhost:${port}/healthz`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
