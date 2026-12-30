import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { loadKvedCodes } from "./load-kved-codes";

// One test: the module keeps its request between the calls, and the steps depend on each other.
test("shares one request, tries again after a failure and keeps the result", async () => {
  const entries = [{ code: "62.01", title: "Комп’ютерне програмування" }];
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json(entries));
  fetchMock.mock.mockImplementationOnce(async () => {
    throw new TypeError("Failed to fetch");
  });

  const failed = await Promise.allSettled([loadKvedCodes(), loadKvedCodes()]);
  assert.deepEqual(
    failed.map((result) => result.status),
    ["rejected", "rejected"],
  );
  assert.equal(fetchMock.mock.callCount(), 1);

  assert.deepEqual(await Promise.all([loadKvedCodes(), loadKvedCodes()]), [entries, entries]);
  assert.deepEqual(await loadKvedCodes(), entries);
  assert.equal(fetchMock.mock.callCount(), 2);
});
