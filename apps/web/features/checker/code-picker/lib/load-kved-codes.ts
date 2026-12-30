import { KvedEntry } from "@unorma/shared/schemas";
import * as z from "zod/mini";
import { fetchJson } from "@/lib/fetch-json";

/** Without a limit a stalled connection would never end in the error with the retry button. */
const TIMEOUT_MS = 10_000;

let request: Promise<KvedEntry[]> | undefined;

/** Fetches the list once per page. After a failure the next call tries again. */
export function loadKvedCodes(): Promise<KvedEntry[]> {
  request ??= fetchJson("/kved-codes.json", z.array(KvedEntry), {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((err: unknown) => {
    request = undefined;
    throw err;
  });
  return request;
}
