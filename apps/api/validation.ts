import { sValidator } from "@hono/standard-validator";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import { API_ERROR_CODES } from "@unorma/shared";
import { errorResponse } from "./errors";

type IssuePath = StandardSchemaV1.Issue["path"];

function toPath(path: IssuePath): (string | number)[] {
  return (path ?? []).map((segment) => {
    const key = typeof segment === "object" ? segment.key : segment;
    return typeof key === "number" ? key : String(key);
  });
}

/**
 * Validates the JSON body against a shared schema. On failure answers 400 with the `ApiError`
 * envelope. Unlike the validator's default response, it never echoes the request body back,
 * because the body may hold personal data (ПІБ, phone, email).
 */
export const validateJson = <Schema extends StandardSchemaV1>(schema: Schema) =>
  sValidator("json", schema, (result, c) => {
    if (result.success) {
      return undefined;
    }
    return errorResponse(
      c,
      400,
      API_ERROR_CODES.validation,
      "Некоректні дані запиту",
      result.error.map((issue) => ({ path: toPath(issue.path), message: issue.message })),
    );
  });
