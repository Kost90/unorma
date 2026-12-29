import { API_ERROR_CODES } from "@unorma/shared";
import { HTTPException } from "hono/http-exception";
import { Hono } from "hono/tiny";
import { describeError, errorResponse } from "./errors";
import { check } from "./routes/check";
import { edr } from "./routes/edr";
import { health } from "./routes/health";
import { leads } from "./routes/leads";
import { mapping } from "./routes/mapping";
import { subscriptions } from "./routes/subscriptions";
import { suggest } from "./routes/suggest";

/**
 * Load heavy route dependencies (Postgres client, AI SDK) with `await import()` inside the handler:
 * they get their own chunk and stay out of the cold start.
 */
export const app = new Hono()
  .route("/", health)
  .route("/", edr)
  .route("/", mapping)
  .route("/", check)
  .route("/", suggest)
  .route("/", leads)
  .route("/", subscriptions);

app.notFound((c) => errorResponse(c, 404, API_ERROR_CODES.notFound, "Не знайдено"));

app.onError((err, c) => {
  if (err instanceof HTTPException && err.status < 500) {
    // The message comes from Hono, not from user input.
    const code = err.status === 400 ? API_ERROR_CODES.validation : API_ERROR_CODES.rejected;
    return errorResponse(c, err.status, code, err.message);
  }
  // Never log the body, the error, its message or raw stack: they may hold personal data.
  console.error(describeError(err));
  return errorResponse(c, 500, API_ERROR_CODES.internal, "Внутрішня помилка сервера");
});
