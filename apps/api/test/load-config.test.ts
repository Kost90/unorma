import assert from "node:assert/strict";
import { test } from "node:test";
import { loadConfig } from "../config/load-config";

const URL = "postgresql://user:secret@localhost/db";
const WEBHOOK_SECRET = "test-webhook-secret-0123456789abcdef";
const noFetch = () => Promise.reject(new Error("Parameter Store must not be called"));

test("local: reads the value from the environment", async () => {
  const env = {
    DEV_DATABASE_URL: URL,
    TURNSTILE_SECRET_KEY: "key",
    TELEGRAM_WEBHOOK_SECRET: WEBHOOK_SECRET,
  };
  const config = await loadConfig(env, noFetch);
  assert.equal(config.databaseUrl, URL);
  assert.equal(config.turnstileSecretKey, "key");
  assert.equal(config.telegramWebhookSecret, WEBHOOK_SECRET);
  assert.equal(config.appVersion, "dev");
});

test("lambda: reads the value by the parameter name", async () => {
  const env = {
    DATABASE_URL_PARAM: "/test/database-url",
    TURNSTILE_SECRET_KEY_PARAM: "/test/turnstile-secret-key",
    TELEGRAM_WEBHOOK_SECRET_PARAM: "/test/telegram-webhook-secret",
  };
  const config = await loadConfig(env, async (names) => {
    assert.deepEqual(names, [
      "/test/database-url",
      "/test/turnstile-secret-key",
      "/test/telegram-webhook-secret",
    ]);
    return new Map([
      ["/test/database-url", URL],
      ["/test/turnstile-secret-key", "key"],
      ["/test/telegram-webhook-secret", WEBHOOK_SECRET],
    ]);
  });
  assert.equal(config.databaseUrl, URL);
  assert.equal(config.turnstileSecretKey, "key");
  assert.equal(config.telegramWebhookSecret, WEBHOOK_SECRET);
});

test("lambda: the parameter wins over the local value", async () => {
  const env = {
    DATABASE_URL_PARAM: "/test/database-url",
    DEV_DATABASE_URL: "postgresql://localhost/dev",
    TURNSTILE_SECRET_KEY: "key",
    TELEGRAM_WEBHOOK_SECRET: WEBHOOK_SECRET,
  };
  const config = await loadConfig(env, async () => new Map([["/test/database-url", URL]]));
  assert.equal(config.databaseUrl, URL);
});

test("lambda: a failed request to Parameter Store stops the start", async () => {
  const env = { DATABASE_URL_PARAM: "/test/database-url", DEV_DATABASE_URL: URL };
  await assert.rejects(
    loadConfig(env, () => Promise.reject(new Error("AccessDenied"))),
    /AccessDenied/,
  );
});

test("local: ignores DATABASE_URL, which could be production", async () => {
  await assert.rejects(loadConfig({ DATABASE_URL: URL }, noFetch), /from DEV_DATABASE_URL/);
});

test("a missing key is named in the error with its source", async () => {
  await assert.rejects(
    loadConfig({}, noFetch),
    /DATABASE_URL from DEV_DATABASE_URL, DATABASE_URL_PARAM is not set/,
  );
  const env = { DATABASE_URL_PARAM: "/test/database-url" };
  await assert.rejects(
    loadConfig(env, async () => new Map()),
    /DATABASE_URL from \/test\/database-url/,
  );
});

test("a webhook secret that Telegram would reject or that is too short stops the start", async () => {
  const load = (secret: string) =>
    loadConfig(
      { DEV_DATABASE_URL: URL, TURNSTILE_SECRET_KEY: "key", TELEGRAM_WEBHOOK_SECRET: secret },
      noFetch,
    );
  for (const secret of ["a".repeat(32), "Az09_-".repeat(6), "a".repeat(256)]) {
    assert.equal((await load(secret)).telegramWebhookSecret, secret);
  }
  // The "+", "/" and "=" of base64, and the ":" of a bot token.
  const forbidden = ["+", "/", "=", ":", " ", "я"].map((char) => `${"a".repeat(32)}${char}`);
  for (const secret of ["", "a".repeat(31), "a".repeat(257), ...forbidden]) {
    await assert.rejects(
      load(secret),
      ({ message }: Error) =>
        message.includes("at TELEGRAM_WEBHOOK_SECRET") &&
        (secret === "" || !message.includes(secret)),
      `"${secret}"`,
    );
  }
});

test("an invalid value does not get into the error", async () => {
  const invalid = "mysql://user:secret@localhost/db";
  const withoutValue = (error: Error) =>
    error.message.includes("at DATABASE_URL") && !error.message.includes("secret");

  await assert.rejects(loadConfig({ DEV_DATABASE_URL: invalid }, noFetch), withoutValue);
  const env = { DATABASE_URL_PARAM: "/test/database-url" };
  await assert.rejects(
    loadConfig(env, async () => new Map([["/test/database-url", invalid]])),
    withoutValue,
  );
});
