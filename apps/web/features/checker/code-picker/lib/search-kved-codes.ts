import type { KvedEntry } from "@unorma/shared/schemas";

/** "62.01", "6201", "62/01". Tried first, so that a list number is not taken for a part of a code: "10. 62.01". */
const FULL_CODE = /(?<!\d)\d{2}[.,:/_–—-]?\d{2}(?!\d)/g;
/** "62 01", "62. 01". */
const SPACED_CODE = /(?<!\d)\d{2}[\s.,:/_–—-]+\d{2}(?!\d)/g;
/** 2010 is a year in "КВЕД-2010" and "ДК 009:2010", not the code 20.10, which does not exist. */
const CLASSIFIER_NAME = /(?<!\p{L})квед\p{L}*(?:[\s–—-]*2010(?!\d))?|009:\s*2010(?!\d)/gu;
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
  const text = normalize(query);
  const matches = text.match(FULL_CODE) ?? text.match(SPACED_CODE) ?? [];
  return [...new Set(matches.map((match) => toDigits(match).replace(/^../, "$&.")))];
}

/** The full codes of the query that the classifier does not have. */
export function findMissingCodes(entries: readonly KvedEntry[], query: string): string[] {
  return findFullCodes(query).filter((code) => !entries.some((entry) => entry.code === code));
}

/** Drops apostrophes: people type different ones or none at all ("комп’ютер", "комп'ютер", "компютер"). */
const normalize = (text: string): string =>
  text.toLowerCase().replace(CLASSIFIER_NAME, " ").replace(APOSTROPHES, "");

const toDigits = (text: string): string => text.replace(/\D/g, "");

const toWords = (text: string): string[] => text.match(/\p{L}+/gu) ?? [];
