import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { getTurnstileToken } from "./get-turnstile-token";

type Options = Record<string, (value?: string) => void>;

let options: Options = {};
const remove = mock.fn();
const onInteractive = mock.fn();

Reflect.set(globalThis, "window", {
  turnstile: {
    render: (_container: unknown, given: Options) => {
      options = given;
      return "widget";
    },
    remove,
  },
});
Reflect.set(globalThis, "document", {
  createElement: () => ({ remove: () => {} }),
  head: { append: (script: { onload: () => void }) => script.onload() },
});

/** Starts a check and waits until the widget is on the page. */
async function start() {
  // The container only goes through to `render`, which is a fake here.
  const container: HTMLElement = Object.create(null);
  const token = getTurnstileToken(container, onInteractive);
  // The test may look at the result later than the promise fails.
  token.catch(() => {});
  await flush();
  return { token };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));
const interactiveCalls = () => onInteractive.mock.calls.map((call) => call.arguments[0]);

mock.timers.enable({ apis: ["setTimeout"] });

beforeEach(() => {
  options = {};
  remove.mock.resetCalls();
  onInteractive.mock.resetCalls();
});

test("gives the token and removes the widget", async () => {
  const { token } = await start();
  options["callback"]?.("token");
  assert.equal(await token, "token");
  assert.deepEqual(remove.mock.calls[0]?.arguments, ["widget"]);
});

test("fails when Cloudflare does not answer in time or reports an error", async () => {
  const silent = await start();
  mock.timers.tick(15_000);
  await assert.rejects(silent.token);

  const refused = await start();
  options["error-callback"]?.();
  await assert.rejects(refused.token);
  assert.equal(remove.mock.callCount(), 2);
});

test("gives a person more time for the click and tells when it is needed", async () => {
  const { token } = await start();
  options["before-interactive-callback"]?.();
  assert.deepEqual(interactiveCalls(), [true]);
  mock.timers.tick(60_000);
  options["after-interactive-callback"]?.();
  options["callback"]?.("token");
  assert.equal(await token, "token");
  assert.equal(interactiveCalls().at(-1), false);
});

test("never waits forever: neither for the click nor after it", async () => {
  const ignored = await start();
  options["before-interactive-callback"]?.();
  mock.timers.tick(120_000);
  await assert.rejects(ignored.token);
  assert.equal(interactiveCalls().at(-1), false);

  const stuck = await start();
  options["before-interactive-callback"]?.();
  options["after-interactive-callback"]?.();
  mock.timers.tick(15_000);
  await assert.rejects(stuck.token);

  const expired = await start();
  options["before-interactive-callback"]?.();
  options["timeout-callback"]?.();
  await assert.rejects(expired.token);
});
