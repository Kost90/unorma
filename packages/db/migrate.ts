// Applies the pending migrations to dev, or to MIGRATION_DATABASE_URL when it is set.
import { sql } from "drizzle-orm";
import { type MigrationMeta, readMigrationFiles } from "drizzle-orm/migrator";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { connect, type Db } from "./client";
import { config } from "./config";

const url = config.migrationDatabaseUrl ?? config.devDatabaseUrl;
const host = url === undefined ? "" : new URL(url).hostname;
if (host.includes("-pooler")) {
  throw new Error('Migrations need the direct connection: remove "-pooler" from the host');
}

const { client, db } = await connect(url);
try {
  const source = config.migrationDatabaseUrl ? "MIGRATION_DATABASE_URL" : "DEV_DATABASE_URL";
  console.log(`Migrating ${host} (${source})`);
  const folder = { migrationsFolder: `${import.meta.dirname}/migrations` };
  const files = readMigrationFiles(folder);

  // Drizzle only looks at the date of the last applied migration. It silently skips an older one that
  // was merged later, and does not notice when an applied file has changed. So check before migrating.
  const before = await readApplied(db);
  warnAboutRemoved(files, before.hashes);
  assertApplied(
    files.filter((file) => file.folderMillis <= before.lastDate),
    before.hashes,
  );
  await migrate(db, folder);
  assertApplied(files, (await readApplied(db)).hashes);
  console.log("Migrations are up to date");
} finally {
  await client.end();
}

/** Hashes of the applied migrations and the date of the last one; nothing on a new database. */
async function readApplied(db: Db): Promise<{ hashes: Set<unknown>; lastDate: number }> {
  const table = await db.execute(sql`select to_regclass('drizzle.__drizzle_migrations') as name`);
  if (!table.rows[0]?.["name"]) return { hashes: new Set(), lastDate: Number.NEGATIVE_INFINITY };
  const { rows } = await db.execute(sql`select hash, created_at from drizzle.__drizzle_migrations`);
  return {
    hashes: new Set(rows.map((row) => row["hash"])),
    lastDate: Math.max(...rows.map((row) => Number(row["created_at"]))),
  };
}

/** Not an error: the file can be on another branch. */
function warnAboutRemoved(files: MigrationMeta[], hashes: Set<unknown>) {
  const known = new Set<unknown>(files.map((file) => file.hash));
  const removed = [...hashes].filter((hash) => !known.has(hash)).length;
  if (removed === 0) return;
  console.warn(
    `Warning: ${removed} applied migration(s) have no matching file here (deleted, edited or on another branch). ` +
      "Their changes are still in the database: see packages/db in CLAUDE.md",
  );
}

function assertApplied(files: MigrationMeta[], hashes: Set<unknown>) {
  const missing = files.filter((file) => !hashes.has(file.hash));
  if (missing.length === 0) return;
  const dates = missing.map((file) => new Date(file.folderMillis).toISOString());
  throw new Error(
    `Migrations skipped, or changed after they were applied; generated at: ${dates.join(", ")}`,
  );
}
