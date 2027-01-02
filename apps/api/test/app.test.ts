import assert from "node:assert/strict";
import { mock, test } from "node:test";
import type { Repository } from "@unorma/db";
import {
  API_ROUTES,
  ApiError,
  LegalRules,
  MappingResponse,
  TURNSTILE_HEADER,
} from "@unorma/shared";
import rulesJson from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { createApp } from "../app";

const config = {
  appVersion: "test",
  databaseUrl: "postgresql://localhost/test",
  turnstileSecretKey: "secret-key",
  telegramWebhookSecret: "webhook-secret",
};

const { rules } = LegalRules.parse(rulesJson);

const link: Awaited<ReturnType<Repository["findKvedLinks"]>>[number] = {
  kvedCode: "62.01",
  kvedTitle: "old",
  kind: "one-to-one",
  naceCode: "62.10",
  naceTitle: "new",
  movedActivities: null,
  sectionCode: "K",
};

const createTestApp = (repository: Partial<Repository> = {}) =>
  createApp(config, async () => ({
    close: async () => {},
    hasKvedCodes: async () => true,
    findKvedLinks: async () => [link],
    findSingleTaxRules: async () => rules,
    activateTelegramSubscription: async () => {},
    deactivateTelegramSubscription: async () => {},
    ...repository,
  }));

/** A valid body for every POST route but the Telegram webhook: it has no daily limit and never answers 400. */
const BODIES: Readonly<Record<string, unknown>> = {
  [API_ROUTES.mapping]: { kvedCodes: ["62.01"] },
  [API_ROUTES.check]: {
    entityType: "fop",
    taxGroup: 3,
    codes: [{ kvedCode: "62.01", naceCodes: ["62.10"] }],
  },
  [API_ROUTES.suggest]: { kvedCode: "62.01" },
  [API_ROUTES.leads]: { name: "Тест", email: "test@example.com", consent: true },
  [API_ROUTES.emailSubscriptions]: { email: "test@example.com" },
};
const dailyLimit = (path: string) => (path === API_ROUTES.mapping ? 30 : 3);
const BOT_CHECKED: readonly string[] = [API_ROUTES.mapping, API_ROUTES.suggest, API_ROUTES.leads];

type App = ReturnType<typeof createApp>;

function post(
  app: App,
  path: string,
  body: unknown,
  token?: string,
  tokenHeader = TURNSTILE_HEADER,
) {
  const headers = new Headers({ "content-type": "application/json" });
  if (token !== undefined) headers.set(tokenHeader, token);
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
  const paths = createTestApp().routes.flatMap((r) => (r.method === "POST" ? r.path : []));
  const covered = [...Object.keys(BODIES), API_ROUTES.telegram];
  assert.deepEqual([...new Set(paths)].sort(), covered.sort());
});

test("every POST route has a daily limit: 30 requests for the mapping, 3 for the others", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const app = createTestApp();
  for (const [path, body] of Object.entries(BODIES)) {
    for (let i = 0; i < dailyLimit(path); i++) {
      const { status } = await post(app, path, body, "token");
      assert.ok(status !== 400 && status !== 403 && status !== 429, `${path}: ${status}`);
    }
    assert.equal((await post(app, path, body, "token")).status, 429, path);
  }
});

test("an invalid body does not count towards the limit and does not use up the token", async (t) => {
  const verify = t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const app = createTestApp();
  for (const [path, body] of Object.entries(BODIES)) {
    for (let i = 0; i < dailyLimit(path); i++)
      assert.equal((await post(app, path, {}, "token")).status, 400, path);
    assert.equal(verify.mock.callCount(), 0);
    assert.notEqual((await post(app, path, body, "token")).status, 429, path);
    verify.mock.resetCalls();
  }
});

test("only the routes with the bot check need a token, and a rejected token counts", async () => {
  const app = createTestApp();
  for (const [path, body] of Object.entries(BODIES)) {
    const response = await post(app, path, body);
    assert.equal(response.status === 403, BOT_CHECKED.includes(path), path);
  }
  for (let i = 0; i < 2; i++) await post(app, API_ROUTES.leads, BODIES[API_ROUTES.leads]);
  assert.equal((await post(app, API_ROUTES.leads, BODIES[API_ROUTES.leads])).status, 429);
});

test("telegram: any number of updates, and an unknown one gets 200, or Telegram would send it again", async () => {
  const app = createTestApp();
  const send = (secret: string) =>
    post(app, API_ROUTES.telegram, { message: {} }, secret, "X-Telegram-Bot-Api-Secret-Token");
  for (let i = 0; i < 50; i++) assert.equal((await send(config.telegramWebhookSecret)).status, 200);
  assert.equal((await send("wrong")).status, 401);
});

test("a body that is too large is rejected before the validation", async () => {
  const response = await post(createTestApp(), API_ROUTES.mapping, "x".repeat(33 * 1024));
  assert.equal(response.status, 413);
  assert.equal(ApiError.parse(await response.json()).error.code, "request_rejected");
});

test("mapping: takes up to 7 codes and answers with the report", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const codes = ["01.11", "01.12", "01.13", "01.14", "01.15", "01.16", "01.19"];
  const app = createTestApp();
  const response = await post(app, API_ROUTES.mapping, { kvedCodes: [...codes, "01.21"] });
  assert.equal(response.status, 400);
  const accepted = await post(app, API_ROUTES.mapping, { kvedCodes: codes }, "token");
  assert.equal(accepted.status, 200);
  const { items } = MappingResponse.parse(await accepted.json());
  assert.deepEqual(
    items.map((item) => item.kvedCode),
    codes,
  );
});

test("mapping: asks for each code once and for the rules of the day in Kyiv", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2027-03-01T22:30:00Z") });
  const findKvedLinks = t.mock.fn(async (_codes: readonly string[]) => [link]);
  const findSingleTaxRules = t.mock.fn(async (_day: string) => rules);
  const app = createTestApp({ findKvedLinks, findSingleTaxRules });
  const body = { kvedCodes: ["68.31", "62.01", "68.31"] };
  const response = await post(app, API_ROUTES.mapping, body, "token");
  assert.deepEqual(findKvedLinks.mock.calls[0]?.arguments, [["68.31", "62.01"]]);
  assert.deepEqual(findSingleTaxRules.mock.calls[0]?.arguments, ["2027-03-02"]);
  assert.equal(MappingResponse.parse(await response.json()).rulesDate, "2027-03-02");
});

test("mapping: data that is not loaded is an error, an unknown code is not", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true }));
  const error = t.mock.method(console, "error", () => {});
  const send = (repository: Partial<Repository>) =>
    post(createTestApp(repository), API_ROUTES.mapping, BODIES[API_ROUTES.mapping], "token");

  assert.equal((await send({ findSingleTaxRules: async () => [] })).status, 500);
  assert.match(String(error.mock.calls[0]?.arguments), /MissingDataError table=legal_rules/);

  const findKvedLinks = async () => [];
  assert.equal((await send({ findKvedLinks, hasKvedCodes: async () => false })).status, 500);
  assert.match(String(error.mock.calls[1]?.arguments), /MissingDataError table=kved_codes/);

  const response = await send({ findKvedLinks });
  assert.equal(response.status, 200);
  assert.equal(MappingResponse.parse(await response.json()).items[0]?.kind, "not-found");
});

test("a request that a limit rejects is logged with the path of its route", async (t) => {
  const info = t.mock.method(console, "info", () => {});
  const app = createTestApp();
  await post(app, API_ROUTES.mapping, "x".repeat(33 * 1024));
  for (let i = 0; i < 4; i++) await post(app, API_ROUTES.leads, BODIES[API_ROUTES.leads]);
  const logged = info.mock.calls.map((call) => {
    const { path, status } = JSON.parse(String(call.arguments));
    return [path, status];
  });
  assert.deepEqual(logged, [
    [API_ROUTES.mapping, 413],
    ...Array.from({ length: 3 }, () => [API_ROUTES.leads, 403]),
    [API_ROUTES.leads, 429],
  ]);
});

test("an unknown URL is not logged", async (t) => {
  const info = t.mock.method(console, "info", () => {});
  const response = await createTestApp().request("/secret-name", {}, {});
  assert.equal(response.status, 404);
  assert.equal(JSON.parse(String(info.mock.calls[0]?.arguments)).path, "/*");
});
