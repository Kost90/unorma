import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

/** One connection for a script or a test. Close it with `client.end()`. */
export async function connect(databaseUrl: string | undefined) {
  if (databaseUrl === undefined) {
    throw new Error("DEV_DATABASE_URL is not set: add it to .env in the repo root");
  }
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  return { client, db: drizzle(client, { schema }) };
}

export type Db = Awaited<ReturnType<typeof connect>>["db"];
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
