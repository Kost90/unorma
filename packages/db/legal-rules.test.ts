// Needs no database: `pnpm test` runs it in CI, because single-tax-rules.json is edited by hand.
import assert from "node:assert/strict";
import { test } from "node:test";
import classifierJson from "@unorma/shared/data/classifier.json" with { type: "json" };
import rulesJson from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { Classifier, LegalRules } from "@unorma/shared/schemas";

const { rules } = LegalRules.parse(rulesJson);

const sampleRule = {
  ruleId: "test.rule",
  version: 1,
  topic: "single_tax",
  entityTypes: ["fop"],
  params: { taxGroups: [1] },
  title: "Тестове правило",
  message: "Не є нормою закону",
  legalTitle: "Тестова стаття",
  legalUrl: "https://example.com/law",
  validFrom: "2027-01-01",
  validTo: null,
  codes: [{ naceCode: "01.11", effect: "blocked" }],
};

const accepts = (...versions: unknown[]) =>
  LegalRules.safeParse({ rules: versions, conditionsWithoutCodes: [] }).success;

test("every code of the rules is a class of the classifier", () => {
  const classes = new Set(
    Classifier.parse(classifierJson)
      .naceCodes.filter((item) => item.level === "class")
      .map((item) => item.code),
  );
  const unknown = rules.flatMap((rule) =>
    rule.codes
      .filter((code) => !classes.has(code.naceCode))
      .map((code) => `${rule.ruleId}: ${code.naceCode}`),
  );
  assert.deepEqual(unknown, []);
});

test("versions of one rule cannot repeat or overlap in time", () => {
  const closed = { ...sampleRule, validTo: "2027-06-30" };
  assert.equal(accepts(closed, { ...sampleRule, version: 2, validFrom: "2027-07-01" }), true);
  assert.equal(accepts({ ...sampleRule, version: 2, validFrom: "2027-07-01" }, closed), true);
  assert.equal(accepts(closed, { ...sampleRule, validFrom: "2027-07-01" }), false);
  assert.equal(accepts(closed, { ...sampleRule, version: 2, validFrom: "2027-06-30" }), false);
  assert.equal(accepts(sampleRule, { ...sampleRule, version: 2, validFrom: "2028-01-01" }), false);
});

test("a warning needs a condition, a code is listed once", () => {
  const withCodes = (...codes: unknown[]) => accepts({ ...sampleRule, codes });
  const warning = { naceCode: "01.11", effect: "warning", condition: "у частині продажу" };
  assert.equal(withCodes(warning), true);
  assert.equal(withCodes({ naceCode: "01.11", effect: "warning" }), false);
  assert.equal(withCodes({ ...warning, condition: " " }), false);
  assert.equal(withCodes(warning, warning), false);
});

test("rejects a link the database would reject and an unknown parameter", () => {
  assert.equal(accepts({ ...sampleRule, legalUrl: "ftp://example.com/law" }), false);
  assert.equal(accepts({ ...sampleRule, legalUrl: "https://example.com/a b" }), false);
  assert.equal(accepts({ ...sampleRule, params: { taxGroups: [1], minArea: 4 } }), false);
});
