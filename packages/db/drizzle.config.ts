import { defineConfig } from "drizzle-kit";

// Only for `drizzle-kit generate`, which needs no database. `migrate.ts` applies the migrations.
export default defineConfig({
  dialect: "postgresql",
  schema: "./schema/index.ts",
  out: "./migrations",
});
