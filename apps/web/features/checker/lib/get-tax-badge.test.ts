import assert from "node:assert/strict";
import { test } from "node:test";
import { getTaxBadge } from "./get-tax-badge";

test("limits only the checked group, not the single tax as a whole", () => {
  const verdict = { entityType: "fop", taxGroup: 1, findings: [] } as const;
  const badge = (status: "ok" | "warning" | "blocked") =>
    getTaxBadge({ ...verdict, findings: [], status });
  assert.deepEqual(badge("ok"), { tone: "ok", label: "Обмежень не знайдено" });
  assert.deepEqual(badge("warning"), { tone: "warning", label: "Є умови для 1 групи" });
  assert.deepEqual(badge("blocked"), { tone: "danger", label: "Не підходить для 1 групи" });
});
