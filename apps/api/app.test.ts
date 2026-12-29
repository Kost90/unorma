import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { API_ROUTES, ApiError, TURNSTILE_HEADER } from "@unorma/shared";
import { createApp } from "./app";

const config = {
  appVersion: "test",
  databaseUrl: "postgresql://localhost/test",
  turnstileSecretKey: "secret-key",
};

/** A valid body for every POST route. */
const BODIES: Readonly<Record<string, unknown>> = {
  [API_ROUTES.edrSearch]: { query: "Тест" },
  [API_ROUTES.mapping]: { kvedCodes: ["62.01"] },
  [API_ROUTES.check]: {
    entityType: "fop",
    taxGroup: 3,
    codes: [{ kvedCode: "62.01", naceCodes: ["62.10"] }],
  },
  [API_ROUTES.suggest]: { kvedCode: "62.01" },
  [API_ROUTES.leads]: { name: "Тест", email: "test@example.com", consent: true },
  [API_ROUTES.subscriptions]: { channel: "telegram" },
};
const BOT_CHECKED: readonly string[] = [API_ROUTES.suggest, API_ROUTES.leads];

type App = ReturnType<typeof createApp>;

function post(app: App, path: string, body: unknown, token?: string) {
  const headers = new Headers({ "content-type": "application/json" });
  if (token !== undefined) headers.set(TURNSTILE_HEADER, token);
  const requestContext = {
    accountId: "",
    apiId: "",
    authentication: null,
    authorizer: {},
    domainName: "",
    domainPrefix: "",
    http: { method: "POST", path, protocol: "HTTP/1.1", sourceIp: "1.1.1.1", userAgent: "" },
    requestId: "",
    routeKey: "$default",
    stage: "$default",
    time: "",
    timeEpoch: 0,
  };
  const init = { method: "POST", headers, body: JSON.stringify(body) };
  return app.request(path, init, { requestContext });
}

mock.method(console, "info", () => {});

test("every POST route is covered by the tests below", () => {
  const paths = createApp(config).routes.flatMap((r) => (r.method === "POST" ? r.path : []));
  assert.deepEqual([...new Set(paths)].sort(), Object.keys(BODIES).sort());
});

test("the fourth request to any POST route is rejected", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const app = createApp(config);
  for (const [path, body] of Object.entries(BODIES)) {
    for (let i = 0; i < 3; i++) {
      const { status } = await post(app, path, body, "token");
      assert.ok(status !== 400 && status !== 403 && status !== 429, `${path}: ${status}`);
    }
    assert.equal((await post(app, path, body, "token")).status, 429, path);
  }
});

test("an invalid body does not count towards the limit and does not use up the token", async (t) => {
  const verify = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const app = createApp(config);
  for (const [path, body] of Object.entries(BODIES)) {
    for (let i = 0; i < 5; i++)
      assert.equal((await post(app, path, {}, "token")).status, 400, path);
    assert.equal(verify.mock.callCount(), 0);
    assert.notEqual((await post(app, path, body, "token")).status, 429, path);
    verify.mock.resetCalls();
  }
});

test("only the routes with the bot check need a token, and a rejected token counts", async () => {
  const app = createApp(config);
  for (const [path, body] of Object.entries(BODIES)) {
    const response = await post(app, path, body);
    const { code } = ApiError.parse(await response.json()).error;
    assert.equal(code === "bot_check_failed", BOT_CHECKED.includes(path), path);
  }
  for (let i = 0; i < 2; i++) await post(app, API_ROUTES.leads, BODIES[API_ROUTES.leads]);
  assert.equal((await post(app, API_ROUTES.leads, BODIES[API_ROUTES.leads])).status, 429);
});

test("an unknown URL is not logged", async (t) => {
  const info = t.mock.method(console, "info", () => {});
  const response = await createApp(config).request("/secret-name", {}, {});
  assert.equal(response.status, 404);
  assert.equal(JSON.parse(String(info.mock.calls[0]?.arguments)).path, "/*");
});
