import { API_ERROR_CODES, TURNSTILE_HEADER } from "@unorma/shared";
import { defineMiddleware } from "hono/handler";
import * as z from "zod/mini";
import { describeError, errorResponse } from "../errors";
import { log } from "../lib/log";
import type { AppEnv } from "../lib/types";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
/** Well below the 10 s timeout of the Lambda, so the client gets our 503. */
const TIMEOUT_MS = 3000;
const MAX_TOKEN_LENGTH = 2048;

/** These mean a bad token. Any other code is a mistake in our configuration or an outage at Cloudflare. */
const TOKEN_ERRORS: ReadonlySet<string> = new Set([
  "invalid-input-response",
  "timeout-or-duplicate",
]);

const VerifyResponse = z.object({
  success: z.boolean(),
  "error-codes": z.optional(z.array(z.string())),
});

type Verdict = { status: "valid" | "invalid" } | { status: "unavailable"; error: string };

/** A token works once, so put this after the body validation: a typo in a form must not use it up. */
export const turnstile = (secretKey: string) =>
  defineMiddleware<AppEnv>(async (c, next) => {
    const token = c.req.header(TURNSTILE_HEADER);
    const verdict: Verdict =
      token && token.length <= MAX_TOKEN_LENGTH
        ? await verify(secretKey, token)
        : { status: "invalid" };

    switch (verdict.status) {
      case "valid":
        return next();
      case "invalid":
        return errorResponse(
          c,
          403,
          API_ERROR_CODES.botCheckFailed,
          "Не вдалося підтвердити, що ви не робот. Спробуйте ще раз",
        );
      case "unavailable":
        log("error", { requestId: c.get("requestId"), error: `Turnstile: ${verdict.error}` });
        return errorResponse(
          c,
          503,
          API_ERROR_CODES.botCheckUnavailable,
          "Перевірка тимчасово недоступна. Спробуйте пізніше",
        );
    }
  });

async function verify(secret: string, token: string): Promise<Verdict> {
  try {
    const response = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      // No `remoteip`: the IP is personal data, and Cloudflare does not require it.
      body: JSON.stringify({ secret, response: token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    // The status is not checked: a rejected request also has a JSON body with error codes.
    const result = VerifyResponse.parse(await response.json());
    if (result.success) return { status: "valid" };

    const codes = result["error-codes"] ?? [];
    return codes.length > 0 && codes.every((code) => TOKEN_ERRORS.has(code))
      ? { status: "invalid" }
      : { status: "unavailable", error: codes.join(",") || "no error codes" };
  } catch (err) {
    return { status: "unavailable", error: describeError(err) };
  }
}
