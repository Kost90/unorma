import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { getMappingResult } from "./get-mapping-result";

test("sends the codes and the Turnstile token to POST /mapping", async () => {
  const answer = { rulesDate: "2027-01-01", items: [], rules: [] };
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json(answer));

  assert.deepEqual(await getMappingResult({ kvedCodes: ["62.01"] }, "token"), answer);

  const [url, init] = fetchMock.mock.calls[0]?.arguments ?? [];
  assert.equal(url, "http://localhost:8787/mapping");
  assert.equal(init?.method, "POST");
  assert.equal(init?.body, '{"kvedCodes":["62.01"]}');
  assert.equal(new Headers(init?.headers).get("X-Turnstile-Token"), "token");
});
