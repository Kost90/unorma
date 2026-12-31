import assert from "node:assert/strict";
import { test } from "node:test";
import { HttpError } from "./fetch-json";
import { getErrorMessage } from "./get-error-message";

test("shows the message of the API", () => {
  const apiError = { code: "rate_limited", message: "Забагато запитів", requestId: "1" } as const;
  assert.equal(getErrorMessage(new HttpError(429, apiError), "fallback"), "Забагато запитів");
});

test("shows the fallback when the answer is not from the API or the request failed", () => {
  assert.equal(getErrorMessage(new HttpError(502), "fallback"), "fallback");
  assert.equal(getErrorMessage(new TypeError("Failed to fetch"), "fallback"), "fallback");
});
