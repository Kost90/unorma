import assert from "node:assert/strict";
import { mock, type TestContext, test } from "node:test";
import type { Repository } from "@unorma/db";
import { API_ROUTES } from "@unorma/shared";
import * as z from "zod/mini";
import { createApp } from "../app";
import type { GetRepository } from "../lib/repository";
import { toBotAction } from "../routes/telegram/bot-actions";

const SECRET = "webhook-secret";
const CHAT_ID = 987654321;
const PERSONAL_DATA = /987654321|Олена|olena|private words/;

const config = {
  appVersion: "test",
  databaseUrl: "postgresql://localhost/test",
  turnstileSecretKey: "secret-key",
  telegramWebhookSecret: SECRET,
};

const chat = { id: CHAT_ID, type: "private", first_name: "Олена", username: "olena" };
const group = { id: -CHAT_ID, type: "group", title: "Олена" };
const message = (text: string) => ({ update_id: 1, message: { message_id: 1, chat, text } });
const member = (status: string) => ({
  update_id: 1,
  my_chat_member: { chat, new_chat_member: { status } },
});

const Reply = z.object({ method: z.string(), chat_id: z.number(), text: z.string() });

const unexpectedQuery = async () => {
  throw new Error("This query must not run");
};

function setUp(t: TestContext, queries: Partial<Repository> = {}) {
  const activate = t.mock.fn(async (_chatId: number) => {});
  const deactivate = t.mock.fn(async (_chatId: number) => {});
  const getRepository = t.mock.fn<GetRepository>(async () => ({
    close: unexpectedQuery,
    hasKvedCodes: unexpectedQuery,
    findKvedLinks: unexpectedQuery,
    findSingleTaxRules: unexpectedQuery,
    activateTelegramSubscription: activate,
    deactivateTelegramSubscription: deactivate,
    ...queries,
  }));
  const info = t.mock.method(console, "info", () => {});
  const error = t.mock.method(console, "error", () => {});
  const app = createApp(config, getRepository);

  const sendText = async (body: string, secret: string | undefined = SECRET) => {
    const headers = new Headers({ "content-type": "application/json" });
    if (secret !== "") headers.set("X-Telegram-Bot-Api-Secret-Token", secret);
    return app.request(API_ROUTES.telegram, { method: "POST", headers, body }, {});
  };
  return {
    send: (update: unknown, secret?: string) => sendText(JSON.stringify(update), secret),
    sendText,
    getRepository,
    activated: () => activate.mock.calls.map((call) => call.arguments[0]),
    deactivated: () => deactivate.mock.calls.map((call) => call.arguments[0]),
    errors: () => error.mock.calls.map((call) => String(call.arguments)),
    logs: () =>
      [...info.mock.calls, ...error.mock.calls].map((call) => String(call.arguments)).join("\n"),
  };
}

test("only /start subscribes, only /stop and a block unsubscribe", () => {
  const subscribe = { type: "subscribe", chatId: CHAT_ID };
  const unsubscribe = { type: "unsubscribe", chatId: CHAT_ID };
  const ignore = { type: "ignore" };
  const cases = [
    [{ message: { chat, text: "/start" } }, subscribe],
    [{ message: { chat, text: "/start site" } }, subscribe],
    [{ message: { chat, text: "/stop" } }, unsubscribe],
    [member("kicked"), unsubscribe],
    [{ message: { chat, text: "/started" } }, ignore],
    [{ message: { chat, text: "please /start" } }, ignore],
    [{ message: { chat, text: "" } }, ignore],
    // A sticker or a photo.
    [{ message: { chat } }, ignore],
    // Unblocked: the person has to press Start again.
    [member("member"), ignore],
    [{ message: { chat: group, text: "/start" } }, ignore],
    [{ my_chat_member: { chat: group, new_chat_member: { status: "kicked" } } }, ignore],
    [{}, ignore],
  ] as const;
  for (const [update, action] of cases) {
    assert.deepEqual(toBotAction(update), action, JSON.stringify(update));
  }
});

test("webhook: /start subscribes the chat and answers how to unsubscribe", async (t) => {
  const { send, activated, deactivated } = setUp(t);
  const response = await send(message("/start site"));
  assert.equal(response.status, 200);
  assert.deepEqual(activated(), [CHAT_ID]);
  assert.deepEqual(deactivated(), []);

  const { text, ...reply } = Reply.parse(await response.json());
  assert.deepEqual(reply, { method: "sendMessage", chat_id: CHAT_ID });
  assert.match(text, /\/stop/);
});

test("webhook: /stop and a block unsubscribe the chat", async (t) => {
  const { send, activated, deactivated } = setUp(t);
  const response = await send(message("/stop"));
  assert.equal(response.status, 200);
  assert.match(Reply.parse(await response.json()).text, /\/start/);
  assert.equal((await send(member("kicked"))).status, 200);
  assert.deepEqual(deactivated(), [CHAT_ID, CHAT_ID]);
  assert.deepEqual(activated(), []);
});

test("webhook: without the right secret nothing is read or stored", async (t) => {
  const { send, sendText, getRepository, logs } = setUp(t);
  for (const secret of ["", "wrong", `${SECRET}1`, SECRET.slice(1)]) {
    assert.equal((await send(message("/start"), secret)).status, 401, secret);
  }
  // 401 and not 200: the body is not parsed before the check.
  assert.equal((await sendText("not json", "wrong")).status, 401);
  assert.equal(getRepository.mock.callCount(), 0);
  assert.doesNotMatch(logs(), /webhook-secret|wrong/);
});

test("webhook: other updates get an empty 200 and do not touch the database", async (t) => {
  const { send, getRepository, errors } = setUp(t);
  const updates = [
    message("private words"),
    member("member"),
    { update_id: 1, message: { chat, sticker: { emoji: "👍" } } },
    { update_id: 1, edited_message: { chat, text: "/start" } },
  ];
  for (const update of updates) {
    const response = await send(update);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "");
  }
  assert.equal(getRepository.mock.callCount(), 0);
  assert.deepEqual(errors(), []);
});

test("webhook: an invalid update gets 200, or Telegram would repeat it, and is logged without its data", async (t) => {
  const { sendText, getRepository, errors, logs } = setUp(t);
  const bodies = [
    "",
    "Олена, private words",
    "null",
    "[]",
    JSON.stringify({ message: { text: "private words" } }),
    JSON.stringify({ message: { chat: { ...chat, id: "olena" }, text: "/start" } }),
    JSON.stringify({ message: { chat: { ...chat, id: 1.5 }, text: "/start" } }),
    JSON.stringify({ message: { chat, text: { private: "private words" } } }),
    JSON.stringify({ my_chat_member: { chat } }),
  ];
  for (const body of bodies) {
    const response = await sendText(body);
    assert.equal(response.status, 200, body);
    assert.equal(await response.text(), "", body);
  }
  assert.equal(getRepository.mock.callCount(), 0);
  assert.equal(errors().length, bodies.length);
  for (const line of errors()) assert.match(line, /Telegram: unexpected update/);
  assert.doesNotMatch(logs(), PERSONAL_DATA);
});

test("webhook: an update over the body limit of the other routes still works", async (t) => {
  const { send, activated } = setUp(t);
  const update = message("/start");
  const quoted = { message_id: 0, chat, text: "я".repeat(40 * 1024) };
  const response = await send({
    ...update,
    message: { ...update.message, reply_to_message: quoted },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(activated(), [CHAT_ID]);
});

test("webhook: a database outage gives 500, so Telegram repeats, and leaks no personal data", async (t) => {
  // The same shape as Drizzle's DrizzleQueryError around a network error.
  const fail = async () => {
    const cause = Object.assign(new Error(`connect ECONNREFUSED for ${CHAT_ID}`), {
      code: "ECONNREFUSED",
      detail: `Key (telegram_chat_id)=(${CHAT_ID})`,
    });
    throw new Error(`Failed query: insert ...\nparams: telegram,${CHAT_ID},active`, { cause });
  };
  const { send, errors, logs } = setUp(t, {
    activateTelegramSubscription: fail,
    deactivateTelegramSubscription: fail,
  });
  for (const update of [message("/start"), message("/stop"), member("kicked")]) {
    const response = await send(update);
    assert.equal(response.status, 500);
    assert.doesNotMatch(await response.text(), PERSONAL_DATA);
  }
  assert.equal(errors().length, 3);
  for (const line of errors()) assert.match(line, /code=ECONNREFUSED/);
  assert.doesNotMatch(logs(), PERSONAL_DATA);
});

test("webhook: the repeat after an outage subscribes the chat", async (t) => {
  const activate = mock.fn(async (_chatId: number) => {});
  activate.mock.mockImplementationOnce(async () => {
    throw new Error("timeout");
  });
  const { send } = setUp(t, { activateTelegramSubscription: activate });
  assert.equal((await send(message("/start"))).status, 500);
  assert.equal((await send(message("/start"))).status, 200);
  assert.deepEqual(activate.mock.calls[1]?.arguments, [CHAT_ID]);
});

test("webhook: a handled update leaves no personal data in the log", async (t) => {
  const { send, logs } = setUp(t);
  for (const update of [message("/start"), message("/stop"), message("private words")]) {
    await send(update);
  }
  assert.match(logs(), /"path":"\/telegram","status":200/);
  assert.doesNotMatch(logs(), PERSONAL_DATA);
});
