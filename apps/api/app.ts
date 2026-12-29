import { API_ERROR_CODES, API_ROUTES } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { errorResponse, handleError } from "./errors";
import type { Config } from "./load-config";
import { rateLimit } from "./middleware/rate-limit";
import { requestId } from "./middleware/request-id";
import { requestLog } from "./middleware/request-log";
import { check } from "./routes/check";
import { edr } from "./routes/edr";
import { health } from "./routes/health";
import { leads } from "./routes/leads";
import { mapping } from "./routes/mapping";
import { subscriptions } from "./routes/subscriptions";
import { suggest } from "./routes/suggest";
import type { AppEnv } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Load heavy route dependencies (Postgres client, AI SDK) with `await import()` inside the handler:
 * they get their own chunk and stay out of the cold start.
 */
export function createApp(config: Config) {
  const app = new Hono<AppEnv>()
    // The order matters: the log needs the ID, and it must also cover the requests the limit rejects.
    .use(requestId, requestLog)
    .on(
      "POST",
      [
        API_ROUTES.edrSearch,
        API_ROUTES.mapping,
        API_ROUTES.check,
        API_ROUTES.suggest,
        API_ROUTES.leads,
        API_ROUTES.subscriptions,
      ],
      rateLimit({ limit: 3, windowMs: DAY_MS }),
    )
    .route("/", health(config))
    .route("/", edr)
    .route("/", mapping)
    .route("/", check)
    .route("/", suggest(config))
    .route("/", leads(config))
    .route("/", subscriptions);

  app.notFound((c) => errorResponse(c, 404, API_ERROR_CODES.notFound, "Не знайдено"));
  app.onError(handleError);
  return app;
}
