import { defineMiddleware } from "hono/handler";
import { routePath } from "hono/route";
import { log } from "../lib/log";
import type { AppEnv } from "../lib/types";

export const requestLog = defineMiddleware<AppEnv>(async (c, next) => {
  const start = performance.now();
  await next();
  log("info", {
    requestId: c.get("requestId"),
    method: c.req.method,
    // The route pattern, not the URL: a mistyped URL can hold anything. A 404 is logged as "/*".
    path: routePath(c, -1),
    status: c.res.status,
    durationMs: Math.round(performance.now() - start),
  });
});
