import type { SingleTaxVerdict } from "@unorma/shared";

/** Names the group: another group may allow the same code, so the label must not speak of the single tax as a whole. */
export function getTaxBadge({ status, taxGroup }: SingleTaxVerdict) {
  switch (status) {
    case "ok":
      return { tone: "ok", label: "Обмежень не знайдено" } as const;
    case "warning":
      return { tone: "warning", label: `Є умови для ${taxGroup} групи` } as const;
    case "blocked":
      return { tone: "danger", label: `Не підходить для ${taxGroup} групи` } as const;
  }
}
