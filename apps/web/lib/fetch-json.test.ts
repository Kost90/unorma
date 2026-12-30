import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import * as z from "zod/mini";
import { fetchJson, HttpError } from "./fetch-json";

const Schema = z.object({ value: z.number() });

const respondWith = (body: string, status = 200) =>
  mock.method(globalThis, "fetch", async () => new Response(body, { status }));

afterEach(() => mock.restoreAll());

test("returns the parsed body and passes the request on", async () => {
  const fetchMock = respondWith('{"value":1}');
  assert.deepEqual(await fetchJson("/data.json", Schema, { method: "POST" }), { value: 1 });
  assert.deepEqual(fetchMock.mock.calls[0]?.arguments, ["/data.json", { method: "POST" }]);
});

test("rejects a body that does not match the schema or is not JSON", async () => {
  respondWith('{"value":"1"}');
  await assert.rejects(fetchJson("/data.json", Schema), { name: "$ZodError" });
  mock.restoreAll();
  // The site answers an unknown path with index.html and status 200.
  respondWith("<!DOCTYPE html>");
  await assert.rejects(fetchJson("/data.json", Schema), SyntaxError);
});

test("throws the status and the error of the API", async () => {
  const error = { code: "rate_limited", message: "Забагато запитів", requestId: "1" };
  respondWith(JSON.stringify({ error }), 429);
  await assert.rejects(fetchJson("/mapping", Schema), (err) => {
    assert.ok(err instanceof HttpError);
    assert.equal(err.status, 429);
    assert.deepEqual(err.apiError, error);
    return true;
  });
});

test("throws only the status when the error is not from the API", async () => {
  respondWith("<h1>Bad gateway</h1>", 502);
  await assert.rejects(fetchJson("/mapping", Schema), (err) => {
    assert.ok(err instanceof HttpError);
    assert.equal(err.status, 502);
    assert.equal(err.apiError, undefined);
    return true;
  });
});
