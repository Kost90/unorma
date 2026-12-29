import assert from "node:assert/strict";
import { test } from "node:test";
import { type GetParametersCommand, SSMClient } from "@aws-sdk/client-ssm";
import { fetchParameters } from "../lib/parameters";

test("asks for decrypted values with a deadline and returns them by name", async (t) => {
  const send = t.mock.method(
    SSMClient.prototype,
    "send",
    async (command: GetParametersCommand, options: { abortSignal?: AbortSignal }) => {
      assert.deepEqual(command.input, { Names: ["/a", "/b", "/missing"], WithDecryption: true });
      assert.ok(options.abortSignal instanceof AbortSignal);
      // Parameter Store does not keep the order of the names.
      return {
        Parameters: [
          { Name: "/b", Value: "2" },
          { Name: "/a", Value: "1" },
        ],
        InvalidParameters: ["/missing"],
      };
    },
  );

  const values = await fetchParameters(["/a", "/b", "/missing"]);

  assert.equal(send.mock.callCount(), 1);
  assert.deepEqual(Object.fromEntries(values), { "/a": "1", "/b": "2" });
});

test("passes on an error from Parameter Store", async (t) => {
  t.mock.method(SSMClient.prototype, "send", () => Promise.reject(new Error("AccessDenied")));
  await assert.rejects(fetchParameters(["/a"]), /AccessDenied/);
});
