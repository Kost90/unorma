import rulesJson from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { LegalRules } from "@unorma/shared/schemas";
import { connect } from "./client";
import { config } from "./config";
import { loadLegalRules } from "./load-legal-rules";

const { rules } = LegalRules.parse(rulesJson);

const { client, db } = await connect(config.migrationDatabaseUrl ?? config.devDatabaseUrl);
try {
  const source = config.migrationDatabaseUrl ? "MIGRATION_DATABASE_URL" : "DEV_DATABASE_URL";
  console.log(`Importing the single-tax rules into ${client.host} (${source})`);
  const result = await db.transaction((tx) => loadLegalRules(tx, rules));
  for (const action of ["inserted", "closed", "superseded"] as const) {
    console.log(`${action}: ${result[action].join(", ") || "none"}`);
  }
  console.log(`unchanged: ${result.unchanged}`);
} finally {
  await client.end();
}
