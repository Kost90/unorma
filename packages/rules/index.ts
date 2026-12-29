import type {
  RuleFinding,
  SINGLE_TAX_PROFILES,
  SingleTaxRule,
  SingleTaxVerdict,
} from "@unorma/shared";

type Profile = (typeof SINGLE_TAX_PROFILES)[number];

const NACE_START = "2027-01-01";

/** Before NACE 2.1-UA starts, the rules of its first day apply. */
export function rulesDateFor(now: Date): string {
  // The Swedish format is YYYY-MM-DD.
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Kyiv" }).format(now);
  return today > NACE_START ? today : NACE_START;
}

/**
 * `codePath`: the class and its parents, the most specific first, e.g. ["47.11", "47.1", "47", "G"].
 * `rules` must not be empty, or every code is "ok", and must not be filtered by code: an allow list blocks
 * the codes it does not have.
 */
export function checkSingleTax(
  codePath: readonly string[],
  rules: readonly SingleTaxRule[],
  profile: Profile,
): SingleTaxVerdict {
  const findings = rules
    .filter(
      (rule) =>
        rule.entityTypes.includes(profile.entityType) &&
        rule.params.taxGroups.includes(profile.taxGroup),
    )
    .flatMap((rule) => findIn(rule, codePath));
  const isBlocked = findings.some((finding) => finding.status === "blocked");
  const status = isBlocked ? "blocked" : findings.length > 0 ? "warning" : "ok";
  return { ...profile, status, findings };
}

function findIn(rule: SingleTaxRule, codePath: readonly string[]): RuleFinding[] {
  const { ruleId } = rule;
  const match = codePath
    .map((code) => rule.codes.find((item) => item.naceCode === code))
    .find((item) => item !== undefined);
  if (match === undefined) {
    const isAllowList = rule.codes.some((item) => item.effect === "allowed");
    return isAllowList ? [{ ruleId, status: "blocked", reason: "not-in-allowed-list" }] : [];
  }
  const { condition } = match;
  switch (match.effect) {
    case "blocked":
      return [{ ruleId, status: "blocked", reason: "forbidden", condition }];
    case "warning":
      return [{ ruleId, status: "warning", reason: "partly-forbidden", condition }];
    case "allowed":
      return condition === undefined
        ? []
        : [{ ruleId, status: "warning", reason: "partly-allowed", condition }];
  }
}
