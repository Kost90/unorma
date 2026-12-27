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

/**
 * An error as text that is safe to log: names, stack frames and, for Postgres errors, the code, table,
 * column and constraint.
 * Never the messages: Drizzle puts the query parameters (name, phone, email) into them, and Postgres
 * and JSON.parse quote the input.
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
