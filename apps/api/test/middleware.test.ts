import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { ApiError, TURNSTILE_HEADER } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { handleError } from "../errors";
import type { AppEnv } from "../lib/types";
import { rateLimit } from "../middleware/rate-limit";
import { requestId } from "../middleware/request-id";
import { requestLog } from "../middleware/request-log";
import { turnstile } from "../middleware/turnstile";

const DAY_MS = 24 * 60 * 60 * 1000;

function setUp(options: { limit?: number; maxWindows?: number } = {}) {
  let time = 0;
  const app = new Hono<AppEnv>()
    .use(requestId, requestLog)
    .on(
      "POST",
      ["/a", "/b"],
      rateLimit({ limit: 3, windowMs: DAY_MS, now: () => time, ...options }),
    )
    .post("/a", (c) => c.text("ok"))
    .post("/b", (c) => c.text("ok"))
    .get("/fail", () => {
      throw new Error("Олена");
    });
  app.onError(handleError);

  const post = async (path: string, sourceIp: string) => {
    const http = { method: "POST", path, protocol: "HTTP/1.1", sourceIp, userAgent: "" };
    const requestContext = {
      accountId: "",
      apiId: "",
      authentication: null,
      authorizer: {},
      domainName: "",
      domainPrefix: "",
      http,
      requestId: "",
      routeKey: "$default",
      stage: "$default",
      time: "",
      timeEpoch: 0,
    };
    return app.request(path, { method: "POST" }, { requestContext });
  };
  return { app, post, advance: (ms: number) => (time += ms) };
}

test("the fourth request in a day is rejected, the next day is open again", async () => {
  const { post, advance } = setUp();
  for (let i = 0; i < 3; i++) assert.equal((await post("/a", "1.1.1.1")).status, 200);

  const rejected = await post("/a", "1.1.1.1");
  assert.equal(rejected.status, 429);
  assert.equal(rejected.headers.get("Retry-After"), "86400");
  assert.equal(ApiError.parse(await rejected.json()).error.code, "rate_limited");

  assert.equal((await post("/b", "1.1.1.1")).status, 200);
  assert.equal((await post("/a", "1.1.1.2")).status, 200);

  advance(DAY_MS);
  assert.equal((await post("/a", "1.1.1.1")).status, 200);
});

test("when the memory is full, only the oldest window is dropped", async () => {
  const { post } = setUp({ limit: 1, maxWindows: 2 });
  for (const ip of ["1.1.1.1", "1.1.1.2", "1.1.1.3"]) await post("/a", ip);
  assert.equal((await post("/a", "1.1.1.2")).status, 429);
  assert.equal((await post("/a", "1.1.1.3")).status, 429);
  assert.equal((await post("/a", "1.1.1.1")).status, 200);
});

test("addresses of one IPv6 /64 network share the limit", async () => {
  const { post } = setUp();
  for (let i = 1; i <= 3; i++) await post("/a", `2001:db8:1:2::${i}`);
  assert.equal((await post("/a", "2001:db8:1:2::4")).status, 429);
  assert.equal((await post("/a", "2001:db8:1:3::1")).status, 200);
});

test("an error has the request ID in the response and in both logs, without its message", async (t) => {
  const error = t.mock.method(console, "error", () => {});
  const info = t.mock.method(console, "info", () => {});
  const response = await setUp().app.request("/fail?name=secret-name", {}, {});

  assert.equal(response.status, 500);
  const id = response.headers.get("X-Request-Id");
  assert.equal(ApiError.parse(await response.json()).error.requestId, id);

  const lines = [...error.mock.calls, ...info.mock.calls].map((call) => String(call.arguments));
  assert.equal(lines.length, 2);
  for (const line of lines) {
    assert.equal(JSON.parse(line).requestId, id);
    assert.doesNotMatch(line, /Олена|secret-name/);
  }
  assert.equal(JSON.parse(String(info.mock.calls[0]?.arguments)).path, "/fail");
});

/** Sends one request with `token` while Cloudflare answers with `reply`. */
async function checkBot(t: TestContext, token: string | undefined, reply: typeof fetch) {
  const verify = t.mock.method(globalThis, "fetch", reply);
  const error = t.mock.method(console, "error", () => {});
  const app = new Hono<AppEnv>()
    .use(requestId)
    .post("/a", turnstile("secret-key"), (c) => c.text("ok"));
  const headers: Record<string, string> = token === undefined ? {} : { [TURNSTILE_HEADER]: token };
  const response = await app.request(
    "/a",
    {
      method: "POST",
      headers: { ...headers, "x-forwarded-for": "1.1.1.1" },
    },
    {},
  );
  const code =
    response.status === 200 ? undefined : ApiError.parse(await response.json()).error.code;
  const logged = error.mock.calls.map((call) => String(call.arguments)).join("\n");
  return { status: response.status, code, logged, requests: verify.mock.calls };
}

test("turnstile: a valid token passes, and only the key and the token are sent", async (t) => {
  const result = await checkBot(t, "token", async () => Response.json({ success: true }));
  assert.equal(result.status, 200);
  assert.equal(result.requests.length, 1);
  const [url, init] = result.requests[0]?.arguments ?? [];
  assert.equal(url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
  assert.deepEqual(JSON.parse(String(init?.body)), { secret: "secret-key", response: "token" });
});

test("turnstile: a missing or oversized token is rejected without a request", async (t) => {
  for (const token of [undefined, "x".repeat(2049)]) {
    const result = await checkBot(t, token, async () => Response.json({ success: true }));
    assert.deepEqual([result.status, result.code], [403, "bot_check_failed"]);
    assert.equal(result.requests.length, 0);
  }
});

test("turnstile: a wrong or used token is rejected", async (t) => {
  for (const error of ["invalid-input-response", "timeout-or-duplicate"]) {
    const reply = async () => Response.json({ success: false, "error-codes": [error] });
    const result = await checkBot(t, "token", reply);
    assert.deepEqual([result.status, result.code], [403, "bot_check_failed"]);
    assert.equal(result.logged, "");
  }
});

test("turnstile: an outage or a wrong key closes the route and is logged without secrets", async (t) => {
  const replies = [
    async () => Response.json({ success: false, "error-codes": ["invalid-input-secret"] }),
    async () => Response.json({ success: false }),
    async () => new Response("<html>token secret-key</html>", { status: 502 }),
    () => Promise.reject(new TypeError("fetch failed: token secret-key")),
  ];
  for (const reply of replies) {
    const result = await checkBot(t, "token", reply);
    assert.deepEqual([result.status, result.code], [503, "bot_check_unavailable"]);
    assert.match(result.logged, /Turnstile: /);
    assert.doesNotMatch(result.logged, /secret-key/);
  }
});

test("turnstile: a silent Cloudflare is cut off before the Lambda times out", async (t) => {
  // Aborts at once, so the test does not wait.
  const timeout = t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  const reply: typeof fetch = async (_url, init) => {
    init?.signal?.throwIfAborted();
    return Response.json({ success: true });
  };
  const result = await checkBot(t, "token", reply);
  assert.deepEqual([result.status, result.code], [503, "bot_check_unavailable"]);
  assert.deepEqual(timeout.mock.calls[0]?.arguments, [3000]);
});
