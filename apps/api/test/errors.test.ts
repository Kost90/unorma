import assert from "node:assert/strict";
import { test } from "node:test";
import { describeError } from "../errors";

test("a failed query is logged without its parameters", () => {
  // The same shape as Drizzle's DrizzleQueryError around a Postgres error.
  const cause = Object.assign(new Error('duplicate key "olena@example.com"'), {
    code: "23505",
    constraint: "subscriptions_email_key",
    detail: "Key (lower(email))=(olena@example.com) already exists.",
  });
  const text = describeError(
    new Error("Failed query: insert ...\nparams: Олена,+380000000001,\n    at home", { cause }),
  );

  assert.doesNotMatch(text, /Олена|380000000001|olena|at home|params/);
  assert.match(text, /code=23505 constraint=subscriptions_email_key/);
  assert.match(text, /\n\s+at .*errors\.test\.ts/);
});

test("a changed message does not get into the log through the stack", () => {
  const error = new Error("Олена");
  // The stack text is built on the first read and keeps the message of that moment.
  assert.match(error.stack ?? "", /Олена/);
  error.message = "changed";
  assert.equal(describeError(error), "Error");
});

test("a missing value is logged with its table and column", () => {
  const error = Object.assign(new Error("null value"), {
    code: "23502",
    table: "leads",
    column: "name",
  });
  assert.match(describeError(error), /^Error code=23502 table=leads column=name\n/);
});

test("an unusual error does not leak its fields and does not throw", () => {
  const error = Object.assign(new Error("Олена\n    at home"), { code: "olena@example.com" });
  assert.match(error.stack ?? "", /at home/);
  error.name = "Олена Тест";
  error.message = "";
  assert.equal(describeError(error), "Error");

  const noStack = new Error("Олена");
  Reflect.set(noStack, "stack", null);
  assert.equal(describeError(noStack), "Error");
});

test("a thrown value that is not an error is not logged", () => {
  assert.equal(describeError("Олена"), "Non-Error thrown");
});
