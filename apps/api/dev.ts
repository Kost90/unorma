import { serve } from "@hono/node-server";
import { TURNSTILE_HEADER } from "@unorma/shared";
import { cors } from "hono/cors";
import { Hono } from "hono/tiny";
import { createApp } from "./app";
import { config } from "./config/config";
import { lazyRepository } from "./lib/repository";

const PORT = 8787;
const WEB_ORIGIN = "http://localhost:3000";

const app = createApp(config, lazyRepository(config.databaseUrl));

// Only here: in production the Function URL adds the CORS headers (infra/app/envs/prod/main.tf), and a second
// set from the app would make browsers reject the response.
const server = new Hono()
  .use(
    cors({
      origin: WEB_ORIGIN,
      allowMethods: ["GET", "POST"],
      allowHeaders: ["content-type", TURNSTILE_HEADER],
    }),
  )
  .all("*", (c) => app.fetch(c.req.raw, {}));

serve({ fetch: server.fetch, port: PORT }, (info) => {
  console.log(`API: http://localhost:${info.port}`);
});
