// Needs no database: a local server plays a Postgres that stops answering.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer, type Socket } from "node:net";
import { type TestContext, test } from "node:test";
import { createRepository } from "./repository";

/** AuthenticationOk and ReadyForQuery of the Postgres protocol. */
const HANDSHAKE = Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49]);

async function connectTo(t: TestContext, onConnection: (socket: Socket) => void) {
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    // The client drops the connection after a timeout.
    socket.on("error", () => {});
    onConnection(socket);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    for (const socket of sockets) socket.destroy();
    server.close();
  });
  const address = server.address();
  assert.ok(address !== null && typeof address === "object");
  return createRepository(`postgresql://user:password@127.0.0.1:${address.port}/test`);
}

test("a database that does not accept the connection gives a named timeout", async (t) => {
  const repository = await connectTo(t, () => {});
  await assert.rejects(repository.hasKvedCodes(), { name: "DatabaseTimeoutError" });
});

test("a database that does not answer a query gives a named timeout", async (t) => {
  const repository = await connectTo(t, (socket) => {
    socket.once("data", () => socket.write(HANDSHAKE));
  });
  await assert.rejects(repository.findKvedLinks(["62.01"]), { name: "DatabaseTimeoutError" });
});

test("another database error keeps its name", async (t) => {
  const repository = await connectTo(t, (socket) => socket.destroy());
  await assert.rejects(
    repository.hasKvedCodes(),
    (err) => err instanceof Error && err.name !== "DatabaseTimeoutError",
  );
});
