// Loads classifier.json (КВЕД-2010, NACE 2.1-UA and the links) into dev, or into
// MIGRATION_DATABASE_URL when it is set. Safe to run again: the result is always the same as the file.
import classifierJson from "@unorma/shared/data/classifier.json" with { type: "json" };
import { Classifier } from "@unorma/shared/schemas";
import { connect } from "./client";
import { config } from "./config";
import { loadClassifier } from "./load-classifier";

const data = Classifier.parse(classifierJson);

const { client, db } = await connect(config.migrationDatabaseUrl ?? config.devDatabaseUrl);
try {
  const source = config.migrationDatabaseUrl ? "MIGRATION_DATABASE_URL" : "DEV_DATABASE_URL";
  console.log(`Importing the classifier into ${client.host} (${source})`);
  await db.transaction((tx) => loadClassifier(tx, data));
  console.log(
    `Imported ${data.kvedCodes.length} old codes, ${data.naceCodes.length} new codes, ${data.links.length} links`,
  );
} finally {
  await client.end();
}
