import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_CODES_PER_REQUEST } from "@unorma/shared/constants";
import { findSelectionError } from "./find-selection-error";

const EDUCATION = { code: "85.59", title: "Інші види освіти, н.в.і.у." };
const HAIRDRESSING = { code: "96.02", title: "Надання послуг перукарнями та салонами краси" };

test("asks for a code when nothing is selected or typed", () => {
  assert.match(findSelectionError([], " ") ?? "", /хоча б один/);
});

test("names every pasted code that is not selected yet", () => {
  const pasted = "85.59, 96.02, 99.98";
  assert.match(findSelectionError([], pasted) ?? "", /: 85\.59, 96\.02, 99\.98$/);
  assert.match(findSelectionError([EDUCATION], pasted) ?? "", /: 96\.02, 99\.98$/);
  assert.match(findSelectionError([EDUCATION, HAIRDRESSING], pasted) ?? "", /: 99\.98$/);
});

test("does not accept a part of a code or a word left in the input", () => {
  assert.match(findSelectionError([EDUCATION], "96") ?? "", /очистьте поле/);
  assert.match(findSelectionError([EDUCATION], "перукар") ?? "", /очистьте поле/);
});

test("accepts the selection when the input is empty or repeats selected codes", () => {
  assert.equal(findSelectionError([EDUCATION], ""), null);
  assert.equal(findSelectionError([EDUCATION, HAIRDRESSING], "96.02 85.59"), null);
});

test("does not lose codes in another format or unfinished ones", () => {
  const selected = [EDUCATION];
  assert.match(findSelectionError(selected, "85.59, 96 02") ?? "", /: 96\.02$/);
  assert.match(findSelectionError(selected, "96 02, 85.59") ?? "", /: 96\.02$/);
  assert.match(findSelectionError(selected, "85.59, 96") ?? "", /: 96$/);
  assert.match(findSelectionError(selected, "85.59, 96.021") ?? "", /: 96\.021$/);
  assert.equal(findSelectionError(selected, "1. 85 59"), null);
});

test("does not ask for more codes than the limit allows", () => {
  const full = Array.from({ length: MAX_CODES_PER_REQUEST }, (_, index) => ({
    code: `62.0${index}`,
    title: "",
  }));
  assert.equal(findSelectionError(full, "96.02"), null);
  assert.match(findSelectionError(full.slice(1), "96.02") ?? "", /: 96\.02$/);
});
