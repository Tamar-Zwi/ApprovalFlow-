import Fastify from "fastify";
import { registerHealthController } from "./controllers/health.controller.js";

const port = Number(process.env.INTAKE_PORT ?? 3001);

const app = Fastify({ logger: true });

registerHealthController(app);

app.listen({ port, host: "0.0.0.0" }).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
