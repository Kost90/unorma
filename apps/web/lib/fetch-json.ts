import { ApiError } from "@unorma/shared/schemas";
import type * as z from "zod/mini";

export class HttpError extends Error {
  override name = "HttpError";
  readonly status: number;
  /** Absent when the answer did not come from our API, e.g. from a CDN. */
  readonly apiError: ApiError["error"] | undefined;

  constructor(status: number, apiError?: ApiError["error"]) {
    super(`HTTP ${status}`);
    this.status = status;
    this.apiError = apiError;
  }
}

/**
 * Throws `HttpError` for a 4xx or 5xx answer. Also throws when the request fails or is aborted, and when the body is
 * not JSON or does not match the schema.
 */
export async function fetchJson<T>(
  url: string,
  schema: z.ZodMiniType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) throw new HttpError(response.status, await readApiError(response));
  return schema.parse(await response.json());
}

async function readApiError(response: Response): Promise<ApiError["error"] | undefined> {
  try {
    return ApiError.parse(await response.json()).error;
  } catch {
    return undefined;
  }
}
