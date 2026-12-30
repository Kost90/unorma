import assert from "node:assert/strict";
import { test } from "node:test";
import {
  type CheckStatus,
  type KvedMapping,
  SINGLE_TAX_PROFILES,
  type SingleTaxProfile,
} from "@unorma/shared";
import { buildActionPlan } from "./build-action-plan";

const [fop1, fop2] = SINGLE_TAX_PROFILES;

/** Every candidate is given by its statuses for ФОП 1 and ФОП 2. */
const mapping = (...candidates: [CheckStatus, CheckStatus][]): KvedMapping => ({
  kvedCode: "62.01",
  title: "old",
  kind: "one-to-one",
  candidates: candidates.map(([first, second]) => ({
    naceCode: "62.10",
    title: "new",
    movedActivities: null,
    singleTax: [
      { ...fop1, status: first, findings: [] },
      { ...fop2, status: second, findings: [] },
    ],
  })),
});

/** The steps of stage 2 without the last one, which is always there. */
const itemSteps = (item: KvedMapping, profile: SingleTaxProfile = fop1) =>
  buildActionPlan([item], profile)[1]?.steps.slice(0, -1);

const CHOOSE = "Оберіть один або кілька нових кодів для 62.01. Варіантів: 2";
const CHECK_TAX = "Перевірте умови єдиного податку для 62.01";
const BLOCKED =
  "Вирішіть, як бути з 62.01: ця діяльність не дозволена на вибраній групі єдиного податку";

test("has three stages, and each one has steps even when nothing limits the codes", () => {
  const plan = buildActionPlan([mapping(["ok", "ok"])], fop1);
  assert.deepEqual(
    plan.map(({ stage, steps }) => [stage, steps.length]),
    [
      [1, 2],
      [2, 1],
      [3, 2],
    ],
  );
});

test("asks to apply to the ЄДР even when the code stays the same", () => {
  const item = mapping(["ok", "ok"]);
  const unchanged = { ...item, kvedCode: "62.10" };
  assert.deepEqual(buildActionPlan([unchanged], fop1)[1]?.steps, [
    "Подайте заяву про зміну кодів у ЄДР за затвердженим порядком",
  ]);
});

test("asks to choose a code and to check the tax", () => {
  assert.deepEqual(itemSteps(mapping(["ok", "ok"], ["ok", "ok"])), [CHOOSE]);
  assert.deepEqual(itemSteps(mapping(["warning", "ok"])), [CHECK_TAX]);
  assert.deepEqual(itemSteps(mapping(["ok", "ok"], ["blocked", "ok"])), [CHOOSE, CHECK_TAX]);
});

test("says when every new code is blocked or there is none", () => {
  assert.deepEqual(itemSteps(mapping(["blocked", "ok"], ["blocked", "ok"])), [BLOCKED]);
  assert.deepEqual(itemSteps(mapping()), [
    "Уточніть новий код для 62.01: у таблиці відповідності його немає",
  ]);
});

test("follows the chosen group", () => {
  const item = mapping(["blocked", "ok"]);
  assert.deepEqual(itemSteps(item, fop1), [BLOCKED]);
  assert.deepEqual(itemSteps(item, fop2), []);
});
