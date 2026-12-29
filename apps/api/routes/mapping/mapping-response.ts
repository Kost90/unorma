import type { KvedLinkRow } from "@unorma/db";
import { checkSingleTax } from "@unorma/rules";
import {
  type KvedMapping,
  type MappingResponse,
  SINGLE_TAX_PROFILES,
  type SingleTaxRule,
} from "@unorma/shared";

export function toMappingResponse(
  codes: readonly string[],
  rows: readonly KvedLinkRow[],
  rules: readonly SingleTaxRule[],
  rulesDate: string,
): MappingResponse {
  const rowsByCode = Map.groupBy(rows, (row) => row.kvedCode);
  const items = codes.map((code) => toKvedMapping(code, rowsByCode.get(code) ?? [], rules));
  const usedRules = new Set(
    items.flatMap((item) =>
      item.candidates.flatMap((candidate) =>
        candidate.singleTax.flatMap((verdict) => verdict.findings.map((f) => f.ruleId)),
      ),
    ),
  );
  return {
    rulesDate,
    items,
    rules: rules
      .filter((rule) => usedRules.has(rule.ruleId))
      .map(({ ruleId, title, message, legalTitle, legalUrl }) => ({
        ruleId,
        title,
        message,
        legalRef: { title: legalTitle, url: legalUrl },
      })),
  };
}

function toKvedMapping(
  kvedCode: string,
  rows: readonly KvedLinkRow[],
  rules: readonly SingleTaxRule[],
): KvedMapping {
  return {
    kvedCode,
    title: rows[0]?.kvedTitle ?? null,
    kind: rows[0]?.kind ?? "not-found",
    candidates: rows.flatMap(({ naceCode, naceTitle, movedActivities, sectionCode }) => {
      // A left join: an old code without links has one row of nulls.
      if (naceCode === null || naceTitle === null) return [];
      const codePath = [naceCode, naceCode.slice(0, 4), naceCode.slice(0, 2)];
      if (sectionCode !== null) codePath.push(sectionCode);
      return {
        naceCode,
        title: naceTitle,
        movedActivities,
        singleTax: SINGLE_TAX_PROFILES.map((profile) => checkSingleTax(codePath, rules, profile)),
      };
    }),
  };
}
