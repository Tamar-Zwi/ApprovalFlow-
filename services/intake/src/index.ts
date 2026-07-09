import Fastify from "fastify";
import { registerHealthController } from "./controllers/health.controller.js";
import { registerInvoiceController } from "./controllers/invoice.controller.js";
import { registerSubscriptionController } from "./controllers/subscription.controller.js";

const port = Number(process.env.INTAKE_PORT ?? 3001);

const app = Fastify({ logger: true });

registerHealthController(app);
registerInvoiceController(app);
registerSubscriptionController(app);

app
  .listen({ port, host: "0.0.0.0" })
  .then(() => {
    console.log(`\n>>> SERVER IS RUNNING ON PORT ${port} - http://localhost:${port}/healthz\n`);
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
