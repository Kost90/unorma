import { MAX_CODES_PER_REQUEST } from "@unorma/shared/constants";
import type { KvedEntry } from "@unorma/shared/schemas";
import { findFullCodes, findUnselectedCodes } from "./search-kved-codes";

/**
 * Why the codes cannot be checked yet, or null. Text left in the input counts too: without this a person who pasted
 * three codes and picked one would get a report on that one only.
 */
export function findSelectionError(selected: readonly KvedEntry[], query: string): string | null {
  // The rest cannot be selected any more: the picker names the codes that are left out.
  if (selected.length >= MAX_CODES_PER_REQUEST) return null;
  const unselected = findUnselectedCodes(selected, query);
  if (unselected.length > 0) {
    return `Виберіть зі списку або видаліть із поля: ${unselected.join(", ")}`;
  }
  if (findFullCodes(query).length === 0 && query.trim() !== "")
    return "Виберіть код зі списку або очистьте поле";
  return selected.length === 0 ? "Виберіть зі списку хоча б один код КВЕД-2010" : null;
}
