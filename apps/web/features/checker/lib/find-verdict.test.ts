import assert from "node:assert/strict";
import { test } from "node:test";
import type { KvedMapping } from "@unorma/shared";
import { getMappingStatus } from "./find-verdict";

const mapping = (...naceCodes: string[]): KvedMapping => ({
  kvedCode: "96.02",
  title: "old",
  kind: "one-to-many",
  candidates: naceCodes.map((naceCode) => ({
    naceCode,
    title: "new",
    movedActivities: null,
    singleTax: [],
  })),
});

test("tells how the old code moves", () => {
  assert.equal(getMappingStatus(mapping()), "not-found");
  assert.equal(getMappingStatus(mapping("96.02")), "unchanged");
  assert.equal(getMappingStatus(mapping("96.21")), "renamed");
  assert.equal(getMappingStatus(mapping("96.21", "96.22")), "choice");
});
