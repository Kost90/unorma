import * as z from "zod/mini";

const PostgresUrl = z.url({ protocol: /^postgres(ql)?$/, hostname: /./ });

const EnvSchema = z.object({
  /** The dev branch in Neon, or a local Postgres. The seed and the tests use only this one. */
  DEV_DATABASE_URL: z.optional(PostgresUrl),
  /** Set by hand for one command, to migrate or import into production instead of dev (infra/README.md). */
  MIGRATION_DATABASE_URL: z.optional(PostgresUrl),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment: ${z.prettifyError(parsed.error)}`);
}

export const config = {
  devDatabaseUrl: parsed.data.DEV_DATABASE_URL,
  migrationDatabaseUrl: parsed.data.MIGRATION_DATABASE_URL,
} as const;
