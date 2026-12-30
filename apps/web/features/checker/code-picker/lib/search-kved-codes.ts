import type { KvedEntry } from "@unorma/shared/schemas";

/** "62.01", "6201", "62/01". Tried first, so that a list number is not taken for a part of a code: "10. 62.01". */
const FULL_CODE = /(?<!\d)\d{2}[.,:/_–—-]?\d{2}(?!\d)/g;
/** "62 01", "62. 01". Not "62, 01" and not a tab: a comma with a space separates codes, a tab separates table cells. */
const SPACED_CODE = /(?<!\d)\d{2}(?:[^\S\t]|[.:/_–—-])+\d{2}(?!\d)/g;
/** 2010 is a year in "КВЕД-2010" and "ДК 009:2010", not the code 20.10, which does not exist. */
const CLASSIFIER_NAME = /(?<!\p{L})квед\p{L}*(?:[\s–—-]*2010(?!\d))?|009:\s*2010(?!\d)/gu;
/** "12.05.2020" has the codes 12.05 and 20.20 in it. A year alone stays: "2015" can be the code 20.15. */
const DATE = /(?<![\d.])(?:0?[1-9]|[12]\d|3[01])\.(?:0[1-9]|1[0-2])\.(?:19|20)\d{2}(?!\d)/g;
/** Takes the place of a code that is already found, so that the numbers around it do not join into another one. */
const CODE_MARK = "\uE000";
/** ".0" in "62.01.0". */
const CODE_SUFFIX = /(?<=\uE000)\.\d(?!\d)/g;
/**
 * "1.", "10)" or a table cell with "10" right before a code. Otherwise only one digit: "96 62.01" starts with an
 * unfinished code.
 */
const LIST_NUMBER = /(?<![\d.,])(?:\d{1,2}[.):\t]|\d)[\s–—-]*(?=\uE000)/g;
/** Also with a letter typed by mistake: "96а". A word like "A4" is a part of the text. */
const UNFINISHED_CODE = /(?<![\p{L}\d])\d[\p{L}\d]*(?:[.,:/_–—-]\d[\p{L}\d]*)*/gu;
const APOSTROPHES = /['’ʼ‘`′´]/g;

/**
 * Full codes in the query decide alone: the text around them is their title, a list number or a note. Without them
 * the digits are the start of a code, and every word must be the start of a word in the title.
 * Keeps the order of `entries`.
 */
export function searchKvedCodes(entries: readonly KvedEntry[], query: string): KvedEntry[] {
  const fullCodes = findFullCodes(query);
  if (fullCodes.length > 0) return entries.filter(({ code }) => fullCodes.includes(code));

  const text = normalize(query);
  const codeStart = toDigits(text);
  const wordStarts = toWords(text);
  if (codeStart === "" && wordStarts.length === 0) return [];

  return entries.filter(({ code, title }) => {
    if (!toDigits(code).startsWith(codeStart)) return false;
    const titleWords = toWords(normalize(title));
    return wordStarts.every((start) => titleWords.some((word) => word.startsWith(start)));
  });
}

/** The full codes of the query in the form "62.01", each once. They may be absent from the classifier. */
export function findFullCodes(query: string): string[] {
  return parseCodes(query).codes;
}

/** The full codes of the query that the classifier does not have. */
export function findMissingCodes(entries: readonly KvedEntry[], query: string): string[] {
  return findFullCodes(query).filter((code) => !entries.some((entry) => entry.code === code));
}

/**
 * What is left to select from a pasted list: its full codes, which may be absent from the classifier, and then the
 * unfinished ones: "96" in "62.01, 96". Empty for a query without full codes.
 */
export function findUnselectedCodes(selected: readonly KvedEntry[], query: string): string[] {
  const { codes, unfinished } = parseCodes(query);
  return [
    ...codes.filter((code) => !selected.some((entry) => entry.code === code)),
    ...(codes.length > 0 ? unfinished : []),
  ];
}

/** Both forms of a code can be in one query: "62.01, 96 02". */
function parseCodes(query: string): { codes: string[]; unfinished: string[] } {
  const found: { index: number; code: string }[] = [];
  let rest = normalize(query);
  for (const pattern of [FULL_CODE, SPACED_CODE]) {
    rest = rest.replace(pattern, (match: string, index: number) => {
      found.push({ index, code: toDigits(match).replace(/^../, "$&.") });
      return CODE_MARK.repeat(match.length);
    });
  }
  found.sort((a, b) => a.index - b.index);
  const unfinished = rest
    .replace(CODE_SUFFIX, " ")
    .replace(LIST_NUMBER, " ")
    .match(UNFINISHED_CODE);
  return {
    codes: [...new Set(found.map(({ code }) => code))],
    unfinished: [...new Set(unfinished ?? [])],
  };
}

/**
 * Drops the numbers that are not codes, and apostrophes: people type different ones or none at all ("комп’ютер",
 * "комп'ютер", "компютер").
 */
const normalize = (text: string): string =>
  text.toLowerCase().replace(CLASSIFIER_NAME, " ").replace(DATE, " ").replace(APOSTROPHES, "");

const toDigits = (text: string): string => text.replace(/\D/g, "");

const toWords = (text: string): string[] => text.match(/\p{L}+/gu) ?? [];
