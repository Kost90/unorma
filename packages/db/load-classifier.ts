import type { Classifier } from "@unorma/shared/schemas";
import { count, notInArray, sql } from "drizzle-orm";
import type { Tx } from "./client";
import { kvedCodes, kvedNaceLinks, naceCodes } from "./schema";

/** Makes the codes and the links in the database the same as in `data`. */
export async function loadClassifier(tx: Tx, data: Classifier): Promise<void> {
  // Codes are never deleted here: legal rules can refer to them, so a person has to decide.
  for (const [table, codes] of [
    [kvedCodes, data.kvedCodes],
    [naceCodes, data.naceCodes],
  ] as const) {
    const unknown = await tx
      .select({ code: table.code })
      .from(table)
      .where(
        notInArray(
          table.code,
          codes.map((item) => item.code),
        ),
      );
    if (unknown.length > 0) {
      const list = unknown.map((row) => row.code).join(", ");
      throw new Error(`The database has codes that classifier.json does not have: ${list}`);
    }
  }

  await tx
    .insert(kvedCodes)
    .values(data.kvedCodes)
    .onConflictDoUpdate({ target: kvedCodes.code, set: { title: sql`excluded.title` } });
  await tx
    .insert(naceCodes)
    .values(data.naceCodes)
    .onConflictDoUpdate({
      target: naceCodes.code,
      set: {
        level: sql`excluded.level`,
        parentCode: sql`excluded.parent_code`,
        title: sql`excluded.title`,
        // The vector was computed from the old title.
        embedding: sql`case when ${naceCodes.title} = excluded.title then ${naceCodes.embedding} end`,
      },
    });

  // Nothing refers to the links, so replace them all: this also removes the ones that are gone.
  await tx.delete(kvedNaceLinks);
  await tx.insert(kvedNaceLinks).values(data.links);

  for (const [table, expected] of [
    [kvedCodes, data.kvedCodes.length],
    [naceCodes, data.naceCodes.length],
    [kvedNaceLinks, data.links.length],
  ] as const) {
    const [row] = await tx.select({ rows: count() }).from(table);
    if (row?.rows !== expected) {
      throw new Error(`Expected ${expected} rows, got ${row?.rows}: nothing was imported`);
    }
  }
}
