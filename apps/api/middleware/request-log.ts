import { defineMiddleware } from "hono/handler";
import { matchedRoutes } from "hono/route";
import { log } from "../lib/log";
import type { AppEnv } from "../lib/types";

/** The path of middleware for every route. */
const ANY_PATH = "/*";

export const requestLog = defineMiddleware<AppEnv>(async (c, next) => {
  const start = performance.now();
  await next();
  // Not just the last one: middleware that is added after a route also matches its path.
  const route = matchedRoutes(c).findLast(({ path }) => path !== ANY_PATH);
  log("info", {
    requestId: c.get("requestId"),
    method: c.req.method,
    // The route pattern, not the URL: a mistyped URL can hold anything. A 404 is logged as "/*".
    path: route?.path ?? ANY_PATH,
    status: c.res.status,
    durationMs: Math.round(performance.now() - start),
  });
});
