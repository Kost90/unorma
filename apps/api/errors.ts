import { API_ERROR_CODES, type ApiError, type ApiErrorCode } from "@unorma/shared";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { log } from "./lib/log";
import type { AppEnv } from "./lib/types";

export function errorResponse(
  c: Context<AppEnv>,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string,
  issues?: NonNullable<ApiError["error"]["issues"]>,
) {
  const error = { code, message, requestId: c.get("requestId") };
  const body: ApiError = { error: issues ? { ...error, issues } : error };
  return c.json(body, status);
}

export function notImplemented(c: Context<AppEnv>) {
  return errorResponse(c, 501, API_ERROR_CODES.notImplemented, "Ще не реалізовано");
}

/** A table that the owner fills by hand is empty. The log shows the name of the table. */
export class MissingDataError extends Error {
  override name = "MissingDataError";
  table: "kved_codes" | "legal_rules";

  constructor(table: MissingDataError["table"]) {
    super(`${table} has no rows for this request`);
    this.table = table;
  }
}

/**
 * Text that is safe to log. Never includes messages: Drizzle puts the query parameters (personal data)
 * into them, and Postgres and JSON.parse quote the input.
 */
export function describeError(err: unknown): string {
  const lines: string[] = [];
  let current: unknown = err;
  for (let depth = 0; depth < 5 && current instanceof Error; depth++) {
    const error = current;
    const details = ["code", "table", "column", "constraint"].flatMap((key) => {
      const value: unknown = Reflect.get(error, key);
      return isIdentifier(value) ? [`${key}=${value}`] : [];
    });
    const name = isIdentifier(error.name) ? error.name : "Error";
    lines.push([depth === 0 ? name : `caused by ${name}`, ...details].join(" "));
    lines.push(...stackFrames(current));
    current = current.cause;
  }
  return lines.length > 0 ? lines.join("\n") : "Non-Error thrown";
}

/** A short name without spaces, so it cannot be a sentence or an email. */
const isIdentifier = (value: unknown): value is string =>
  typeof value === "string" && /^[\w.$-]{1,100}$/.test(value);

/** The "at ..." lines after the message. A message can have such lines too, so it is cut off first. */
function stackFrames({ stack, message }: Error): string[] {
  // Without a message there is no telling where it ends in the stack.
  if (typeof stack !== "string" || !message) return [];
  const start = stack.indexOf(message);
  if (start === -1) return [];
  return stack
    .slice(start + message.length)
    .split("\n")
    .filter((line) => /^\s+at /.test(line));
}

export function handleError(err: Error, c: Context<AppEnv>) {
  if (err instanceof HTTPException && err.status < 500) {
    // The message comes from Hono, not from user input.
    const code = err.status === 400 ? API_ERROR_CODES.validation : API_ERROR_CODES.rejected;
    return errorResponse(c, err.status, code, err.message);
  }
  // Never log the body, the error, its message or raw stack: they may hold personal data.
  log("error", { requestId: c.get("requestId"), error: describeError(err) });
  return errorResponse(c, 500, API_ERROR_CODES.internal, "Внутрішня помилка сервера");
}
