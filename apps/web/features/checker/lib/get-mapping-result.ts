import { API_ROUTES, type MappingRequest, MappingResponse, TURNSTILE_HEADER } from "@unorma/shared";
import { config } from "@/config";
import { fetchJson } from "@/lib/fetch-json";

/** Longer than the 10 s timeout of the Lambda, so that its own error arrives first. */
const TIMEOUT_MS = 15_000;

export const getMappingResult = async (req: MappingRequest, turnstileToken: string) => {
  return await fetchJson<MappingResponse>(
    new URL(API_ROUTES.mapping, config.apiUrl).href,
    MappingResponse,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        [TURNSTILE_HEADER]: turnstileToken,
      },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
};
