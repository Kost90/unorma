import { API_ERROR_CODES, API_ROUTES } from "@unorma/shared";
import { bodyLimit } from "hono/body-limit";
import { Hono } from "hono/tiny";
import type { Config } from "./config/load-config";
import { errorResponse, handleError } from "./errors";
import type { GetRepository } from "./lib/repository";
import type { AppEnv } from "./lib/types";
import { rateLimit } from "./middleware/rate-limit";
import { requestId } from "./middleware/request-id";
import { requestLog } from "./middleware/request-log";
import { check } from "./routes/check";
import { emailSubscriptions } from "./routes/email-subscriptions";
import { health } from "./routes/health";
import { leads } from "./routes/leads";
import { mapping } from "./routes/mapping/mapping";
import { suggest } from "./routes/suggest";
import { telegram } from "./routes/telegram/telegram";

const DAY_MS = 24 * 60 * 60 * 1000;
/** The largest valid body, a lead with a message of 2000 characters, is about 15 KB. */
const MAX_BODY_BYTES = 32 * 1024;

/**
 * Load heavy route dependencies (Postgres client, AI SDK) with `await import()` inside the handler:
 * they get their own chunk and stay out of the cold start.
 */
export function createApp(config: Config, getRepository: GetRepository) {
  const app = new Hono<AppEnv>()
    // The order matters: the log needs the ID, and it must also cover the requests the limit rejects.
    .use(requestId, requestLog)
    // Before the body limit: Telegram would send a rejected update again.
    .route("/", telegram(config, getRepository))
    .use(
      bodyLimit({
        maxSize: MAX_BODY_BYTES,
        onError: (c) => errorResponse(c, 413, API_ERROR_CODES.rejected, "Завеликий запит"),
      }),
    )
    .on("POST", API_ROUTES.mapping, rateLimit({ limit: 30, windowMs: DAY_MS }))
    .on(
      "POST",
      [API_ROUTES.check, API_ROUTES.suggest, API_ROUTES.leads, API_ROUTES.emailSubscriptions],
      rateLimit({ limit: 3, windowMs: DAY_MS }),
    )
    .route("/", health(config))
    .route("/", mapping(config, getRepository))
    .route("/", check)
    .route("/", suggest(config))
    .route("/", leads(config))
    .route("/", emailSubscriptions);

  app.notFound((c) => errorResponse(c, 404, API_ERROR_CODES.notFound, "Не знайдено"));
  app.onError(handleError);
  return app;
}
