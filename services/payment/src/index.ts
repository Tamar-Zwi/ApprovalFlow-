import Fastify from "fastify";
import { registerHealthController } from "./controllers/health.controller.js";
import { registerSubscriptionController } from "./controllers/subscription.controller.js";

const port = Number(process.env.PAYMENT_PORT ?? 3003);

const app = Fastify({ logger: true });

registerHealthController(app);
registerSubscriptionController(app);

app
  .listen({ port, host: "0.0.0.0" })
  .then(() => {
    app.log.info(`SERVER IS RUNNING ON PORT ${port} - http://localhost:${port}/healthz`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
