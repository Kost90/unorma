import { API_ERROR_CODES, type ApiError, type ApiErrorCode } from "@unorma/shared";
import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

/** Builds the shared `ApiError` envelope. Every non-2xx response goes through here. */
export function errorResponse(
  c: Context,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string,
  issues?: NonNullable<ApiError["error"]["issues"]>,
) {
  const body: ApiError = { error: issues ? { code, message, issues } : { code, message } };
  return c.json(body, status);
}

/** Placeholder for routes whose business logic is not written yet. */
export function notImplemented(c: Context) {
  return errorResponse(c, 501, API_ERROR_CODES.notImplemented, "Ще не реалізовано");
}
