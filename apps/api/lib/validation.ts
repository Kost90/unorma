import { sValidator } from "@hono/standard-validator";
import type { StandardSchemaV1 } from "@standard-schema/spec";
import { API_ERROR_CODES } from "@unorma/shared";
import type { Context } from "hono";
import { errorResponse } from "../errors";
import type { AppEnv } from "./types";

type IssuePath = StandardSchemaV1.Issue["path"];

function toPath(path: IssuePath): (string | number)[] {
  return (path ?? []).map((segment) => {
    const key = typeof segment === "object" ? segment.key : segment;
    return typeof key === "number" ? key : String(key);
  });
}

/**
 * Unlike the validator's default response, never echoes the request body back: it may hold personal
 * data (ПІБ, phone, email).
 */
export const validateJson = <Schema extends StandardSchemaV1>(schema: Schema) =>
  sValidator("json", schema, (result, c: Context<AppEnv>) => {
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
