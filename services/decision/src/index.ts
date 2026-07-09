import Fastify from "fastify";
import { registerHealthController } from "./controllers/health.controller.js";
import { registerSubscriptionController } from "./controllers/subscription.controller.js";
import { registerReviewController } from "./controllers/review.controller.js";

const port = Number(process.env.DECISION_PORT ?? 3002);

const app = Fastify({ logger: true });

registerHealthController(app);
registerSubscriptionController(app);
registerReviewController(app);

app
  .listen({ port, host: "0.0.0.0" })
  .then(() => {
    app.log.info(`SERVER IS RUNNING ON PORT ${port} - http://localhost:${port}/healthz`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
