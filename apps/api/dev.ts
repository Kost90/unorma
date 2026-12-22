import { serve } from "@hono/node-server";
import { app } from "./app";

const PORT = 8787;

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`API: http://localhost:${info.port}`);
});
