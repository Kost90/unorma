import { isDeepStrictEqual } from "node:util";
import type { LegalRule } from "@unorma/shared/schemas";
import { and, eq, inArray, notLike } from "drizzle-orm";
import type { Tx } from "./client";
import { legalRuleNaceCodes, legalRules, naceCodes } from "./schema";

const versionKey = (rule: { ruleId: string; version: number }) => `${rule.ruleId}@${rule.version}`;

type CodeRow = Pick<typeof legalRuleNaceCodes.$inferSelect, "naceCode" | "effect" | "condition">;

/** What must never change in a loaded version. `validTo` is not here: a version can be closed later. */
const fixedContent = (
  rule: Omit<LegalRule, "codes" | "params" | "validTo"> & { params: unknown },
  codes: readonly CodeRow[],
) => ({
  topic: rule.topic,
  entityTypes: rule.entityTypes.toSorted(),
  params: rule.params,
  title: rule.title,
  message: rule.message,
  legalTitle: rule.legalTitle,
  legalUrl: rule.legalUrl,
  validFrom: rule.validFrom,
  codes: new Map(codes.map((code) => [code.naceCode, [code.effect, code.condition]])),
});

type Period = Pick<LegalRule, "validFrom" | "validTo">;

const nextDay = (day: string) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

/** Whether `periods` leave no day of `period` without a version. `validTo` is the last day. */
function covers(periods: readonly Period[], period: Period): boolean {
  let uncovered = period.validFrom;
  for (const { validFrom, validTo } of periods.toSorted((a, b) =>
    a.validFrom < b.validFrom ? -1 : 1,
  )) {
    if (validFrom > uncovered) return false;
    if (validTo === null) return true;
    if (validTo >= uncovered) uncovered = nextDay(validTo);
    if (period.validTo !== null && uncovered > period.validTo) return true;
  }
  return false;
}

async function assertCodesExist(tx: Tx, rules: readonly LegalRule[]) {
  const known = new Set(
    (await tx.select({ code: naceCodes.code }).from(naceCodes)).map((row) => row.code),
  );
  const missing = new Set(
    rules.flatMap((rule) => rule.codes.map((code) => code.naceCode)).filter((c) => !known.has(c)),
  );
  if (missing.size > 0) {
    throw new Error(
      `nace_codes does not have ${[...missing].join(", ")}: run \`pnpm db-import\` first`,
    );
  }
}

/**
 * Loaded versions are never rewritten or deleted. To correct a version that was wrong from the start,
 * replace it in the file with one that has a higher number and covers the same dates: the old one is
 * then marked as superseded.
 */
export async function loadLegalRules(tx: Tx, rules: readonly LegalRule[]) {
  const stored = await tx
    .select()
    .from(legalRules)
    // The "dev." rules come from the seed.
    .where(and(eq(legalRules.topic, "single_tax"), notLike(legalRules.ruleId, "dev.%")));
  const storedCodes = await tx
    .select()
    .from(legalRuleNaceCodes)
    .where(
      inArray(
        legalRuleNaceCodes.legalRuleId,
        stored.map((row) => row.id),
      ),
    );
  const codesById = Map.groupBy(storedCodes, (code) => code.legalRuleId);
  const storedByKey = new Map(stored.map((row) => [versionKey(row), row]));
  const fileKeys = new Set(rules.map(versionKey));
  const closed: string[] = [];
  const superseded: string[] = [];
  let unchanged = 0;

  // Closed and superseded versions free their dates, so this goes before the inserts.
  for (const row of stored) {
    if (row.supersededAt !== null || fileKeys.has(versionKey(row))) continue;
    const versions = rules.filter((rule) => rule.ruleId === row.ruleId);
    if (!versions.some((rule) => rule.version > row.version) || !covers(versions, row)) {
      throw new Error(
        `${versionKey(row)} is loaded, but the file has neither it nor newer versions for all its dates. ` +
          "If the law has changed, keep it in the file and set its validTo",
      );
    }
    await tx.update(legalRules).set({ supersededAt: new Date() }).where(eq(legalRules.id, row.id));
    superseded.push(versionKey(row));
  }

  const added: LegalRule[] = [];
  for (const rule of rules) {
    const key = versionKey(rule);
    const row = storedByKey.get(key);
    if (row === undefined) {
      added.push(rule);
      continue;
    }
    if (row.supersededAt !== null) {
      throw new Error(`${key} is superseded in the database: use a new version number`);
    }
    const fileCodes = rule.codes.map((code) => ({ ...code, condition: code.condition ?? null }));
    const isSame = isDeepStrictEqual(
      fixedContent(rule, fileCodes),
      fixedContent(row, codesById.get(row.id) ?? []),
    );
    if (!isSame || (row.validTo !== null && row.validTo !== rule.validTo)) {
      throw new Error(
        `${key} is already loaded with other content. If it was wrong, replace it in the file with a higher version ` +
          "for the same dates. If the law has changed, only set its validTo and add the next version",
      );
    }
    if (row.validTo === rule.validTo) {
      unchanged += 1;
    } else {
      await tx.update(legalRules).set({ validTo: rule.validTo }).where(eq(legalRules.id, row.id));
      closed.push(key);
    }
  }

  if (added.length > 0) await assertCodesExist(tx, added);
  for (const { codes, ...rule } of added) {
    const [inserted] = await tx.insert(legalRules).values(rule).returning({ id: legalRules.id });
    if (inserted === undefined) throw new Error(`${versionKey(rule)} was not inserted`);
    await tx
      .insert(legalRuleNaceCodes)
      .values(codes.map((code) => ({ ...code, legalRuleId: inserted.id })));
  }
  return { inserted: added.map(versionKey), closed, superseded, unchanged };
}
