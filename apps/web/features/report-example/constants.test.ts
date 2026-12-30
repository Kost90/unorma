import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSingleTax, rulesDateFor } from "@unorma/rules";
import { SINGLE_TAX_PROFILES } from "@unorma/shared/constants";
import classifier from "@unorma/shared/data/classifier.json" with { type: "json" };
import rulesFile from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { LegalRules } from "@unorma/shared/schemas";
import { EXAMPLE_PLAN, EXAMPLE_ROWS, EXAMPLE_SUMMARY } from "./constants";

const [, fop2] = SINGLE_TAX_PROFILES;

const rulesDate = rulesDateFor(new Date());
const rules = LegalRules.parse(rulesFile).rules.filter(
  ({ validFrom, validTo }) => validFrom <= rulesDate && (validTo === null || validTo >= rulesDate),
);

function getCodePath(code: string): string[] {
  const entry = classifier.naceCodes.find((item) => item.code === code);
  assert.ok(entry, `NACE 2.1-UA has no code ${code}`);
  return entry.parentCode === null ? [code] : [code, ...getCodePath(entry.parentCode)];
}

for (const { kvedCode, title, naceCodes, status } of EXAMPLE_ROWS) {
  test(`shows ${kvedCode} the way the checker does`, () => {
    const entry = classifier.kvedCodes.find(({ code }) => code === kvedCode);
    assert.equal(title, entry?.title);

    const links = classifier.links.filter((link) => link.kvedCode === kvedCode);
    assert.deepEqual(
      naceCodes,
      links.map((link) => link.naceCode),
    );

    const taxStatuses = naceCodes.map(
      (code) => checkSingleTax(getCodePath(code), rules, fop2).status,
    );
    const expected = status.tone === "danger" ? "blocked" : "ok";
    assert.deepEqual(
      taxStatuses,
      naceCodes.map(() => expected),
    );
    assert.equal(status.tone === "warning", naceCodes.length > 1);
    if (status.tone === "ok") {
      const isSameCode = naceCodes[0] === kvedCode;
      assert.equal(status.label, isSameCode ? "Номер коду не зміниться" : "Код зміниться");
    }
    if (status.tone === "danger") {
      assert.equal(status.label, `Не підходить для ${fop2.taxGroup} групи`);
    }
  });
}

test("has a step in the plan for each code that needs one", () => {
  // The last step is about the application to the ЄДР, not about a code.
  const steps = EXAMPLE_PLAN[1].steps.slice(0, -1);
  const rows = EXAMPLE_ROWS.filter(({ status }) => status.tone !== "ok");
  assert.equal(steps.length, rows.length);
  for (const [index, { kvedCode, naceCodes, status }] of rows.entries()) {
    const step = steps[index] ?? "";
    assert.ok(step.includes(kvedCode), step);
    if (status.tone === "warning") assert.ok(step.endsWith(`Варіантів: ${naceCodes.length}`), step);
  }
});

test("counts the rows of each status in the summary", () => {
  let total = 0;
  for (const { tone, label } of EXAMPLE_SUMMARY) {
    const count = EXAMPLE_ROWS.filter(({ status }) => status.tone === tone).length;
    assert.equal(Number.parseInt(label, 10), count);
    total += count;
  }
  assert.equal(total, EXAMPLE_ROWS.length);
});
