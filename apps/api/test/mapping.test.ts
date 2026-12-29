import assert from "node:assert/strict";
import { test } from "node:test";
import type { KvedLinkRow } from "@unorma/db";
import { checkSingleTax, rulesDateFor } from "@unorma/rules";
import {
  LegalRules,
  MappingResponse,
  SINGLE_TAX_PROFILES,
  type SingleTaxRule,
} from "@unorma/shared";
import rulesJson from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { toMappingResponse } from "../routes/mapping/mapping-response";

const DAY = "2027-01-01";
const rules = LegalRules.parse(rulesJson).rules.filter(
  (rule) => rule.validFrom <= DAY && (rule.validTo === null || rule.validTo >= DAY),
);

const row = (kvedCode: string, naceCode: string, sectionCode: string): KvedLinkRow => ({
  kvedCode,
  kvedTitle: `old ${kvedCode}`,
  kind: "one-to-one",
  naceCode,
  naceTitle: `new ${naceCode}`,
  movedActivities: null,
  sectionCode,
});

const testRule = (values: Partial<SingleTaxRule>): SingleTaxRule => ({
  ruleId: "test.rule",
  entityTypes: ["fop"],
  params: { taxGroups: [1, 2, 3] },
  title: "t",
  message: "m",
  legalTitle: "l",
  legalUrl: "https://example.com",
  codes: [],
  ...values,
});

const [fop1] = SINGLE_TAX_PROFILES;

test("statuses for ФОП 1, 2, 3 and ТОВ 3 by the real rules", () => {
  const expected = {
    "62.10": ["blocked", "ok", "ok", "ok"],
    "92.00": ["blocked", "blocked", "blocked", "blocked"],
    "68.32": ["blocked", "warning", "ok", "ok"],
    "96.21": ["warning", "ok", "ok", "ok"],
  };
  for (const [code, statuses] of Object.entries(expected)) {
    const actual = SINGLE_TAX_PROFILES.map(
      (profile) => checkSingleTax([code], rules, profile).status,
    );
    assert.deepEqual(actual, statuses, code);
  }
});

test("a rule for an upper level covers the class, and the most specific code wins", () => {
  const path = ["01.11", "01.1", "01", "A"];
  for (const naceCode of path) {
    const rule = testRule({ codes: [{ naceCode, effect: "blocked" }] });
    assert.equal(checkSingleTax(path, [rule], fop1).status, "blocked", naceCode);
  }
  const mixed = testRule({
    codes: [
      { naceCode: "01", effect: "blocked" },
      { naceCode: "01.11", effect: "warning", condition: "c" },
    ],
  });
  assert.deepEqual(checkSingleTax(path, [mixed], fop1).findings, [
    { ruleId: "test.rule", status: "warning", reason: "partly-forbidden", condition: "c" },
  ]);
});

test("the mapper applies a rule for any parent of the new code", () => {
  for (const naceCode of ["62.10", "62.1", "62", "K"]) {
    const rule = testRule({ codes: [{ naceCode, effect: "blocked" }] });
    const [item] = toMappingResponse(["62.01"], [row("62.01", "62.10", "K")], [rule], DAY).items;
    assert.equal(item?.candidates[0]?.singleTax[0]?.status, "blocked", naceCode);
  }
});

test("every finding says why the rule limits the code", () => {
  const reasonsFor = (code: string) =>
    checkSingleTax([code], rules, fop1).findings.map((f) => [f.ruleId, f.status, f.reason]);
  assert.deepEqual(reasonsFor("47.11"), [
    ["single-tax.excise-goods", "warning", "partly-forbidden"],
    ["single-tax.group-1-activities", "warning", "partly-allowed"],
  ]);
  assert.deepEqual(reasonsFor("92.00"), [
    ["single-tax.gambling", "blocked", "forbidden"],
    ["single-tax.group-1-activities", "blocked", "not-in-allowed-list"],
  ]);
});

test("a finding keeps the condition of the rule", () => {
  for (const effect of ["blocked", "warning", "allowed"] as const) {
    const rule = testRule({ codes: [{ naceCode: "01.11", effect, condition: "c" }] });
    const { findings } = checkSingleTax(["01.11"], [rule], fop1);
    assert.deepEqual(
      findings.map((finding) => finding.condition),
      ["c"],
      effect,
    );
  }
});

test("an allow list blocks only the codes it does not have", () => {
  const rule = testRule({ codes: [{ naceCode: "01.11", effect: "allowed" }] });
  assert.equal(checkSingleTax(["01.11"], [rule], fop1).status, "ok");
  assert.equal(checkSingleTax(["01.12"], [rule], fop1).status, "blocked");
});

test("keeps the order of the request and reports an unknown code", () => {
  const rows = [row("62.01", "62.10", "K"), row("68.31", "68.31", "M")];
  const response = toMappingResponse(["68.31", "99.98", "62.01"], rows, rules, DAY);
  assert.deepEqual(
    response.items.map((item) => [item.kvedCode, item.kind, item.candidates.length]),
    [
      ["68.31", "one-to-one", 1],
      ["99.98", "not-found", 0],
      ["62.01", "one-to-one", 1],
    ],
  );
  assert.equal(response.items[1]?.title, null);
  MappingResponse.parse(response);
});

test("lists every rule the findings refer to once, and no other", () => {
  const rows = [row("68.31", "68.31", "M"), row("68.31", "68.32", "M")];
  const response = toMappingResponse(["68.31"], rows, rules, DAY);
  assert.deepEqual(response.rules.map((rule) => rule.ruleId).sort(), [
    "single-tax.group-1-activities",
    "single-tax.real-estate-agents",
  ]);
});

test("an old code without links has no candidates", () => {
  const empty: KvedLinkRow = {
    kvedCode: "01.11",
    kvedTitle: "t",
    kind: null,
    naceCode: null,
    naceTitle: null,
    movedActivities: null,
    sectionCode: null,
  };
  const [item] = toMappingResponse(["01.11"], [empty], rules, DAY).items;
  assert.deepEqual(item, { kvedCode: "01.11", title: "t", kind: "not-found", candidates: [] });
});

test("the rules date is not before 2027 and follows the time in Kyiv", () => {
  assert.equal(rulesDateFor(new Date("2026-12-29T12:00:00Z")), "2027-01-01");
  assert.equal(rulesDateFor(new Date("2027-03-01T12:00:00Z")), "2027-03-01");
  assert.equal(rulesDateFor(new Date("2027-03-01T22:30:00Z")), "2027-03-02");
});
