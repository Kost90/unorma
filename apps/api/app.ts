import { API_ERROR_CODES } from "@unorma/shared";
import { HTTPException } from "hono/http-exception";
import { Hono } from "hono/tiny";
import { errorResponse } from "./errors";
import { check } from "./routes/check";
import { edr } from "./routes/edr";
import { health } from "./routes/health";
import { leads } from "./routes/leads";
import { mapping } from "./routes/mapping";
import { subscriptions } from "./routes/subscriptions";
import { suggest } from "./routes/suggest";

/**
 * The whole API: one Hono app, deployed as one Lambda.
 * Heavy dependencies of a route (Postgres client, AI SDK) must be loaded with `await import()`
 * inside the handler, so esbuild splits them into separate chunks and a cold start loads only
 * the main chunk.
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
    // e.g. malformed JSON body; the message comes from Hono, not from user input.
    const code = err.status === 400 ? API_ERROR_CODES.validation : API_ERROR_CODES.rejected;
    return errorResponse(c, err.status, code, err.message);
  }
  // Log name and stack only. Never the request body or the whole error object: driver errors
  // carry fields such as Postgres `detail` that may hold personal data (email, phone).
  console.error(
    err instanceof Error ? `${err.name}: ${err.stack ?? err.message}` : "Non-Error thrown",
  );
  return errorResponse(c, 500, API_ERROR_CODES.internal, "Внутрішня помилка сервера");
});
