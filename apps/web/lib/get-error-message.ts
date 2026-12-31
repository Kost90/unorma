import { HttpError } from "./fetch-json";

/** The API writes its messages for the user, in Ukrainian. `fallback` is for an error without one. */
export function getErrorMessage(err: unknown, fallback: string): string {
  const apiMessage = err instanceof HttpError ? err.apiError?.message : undefined;
  return apiMessage ?? fallback;
}
