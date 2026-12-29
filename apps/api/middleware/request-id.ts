import { defineMiddleware } from "hono/handler";
import type { AppEnv } from "../lib/types";

export const requestId = defineMiddleware<AppEnv>(async (c, next) => {
  // The Lambda ID is also in the START and REPORT lines of CloudWatch.
  const id = c.env.lambdaContext?.awsRequestId ?? crypto.randomUUID();
  c.set("requestId", id);
  c.header("X-Request-Id", id);
  await next();
});
