import assert from "node:assert/strict";
import { test } from "node:test";
import classifier from "@unorma/shared/data/classifier.json" with { type: "json" };
import {
  findFullCodes,
  findMissingCodes,
  findUnselectedCodes,
  searchKvedCodes,
} from "./search-kved-codes";

const entries = classifier.kvedCodes;
const search = (query: string) => searchKvedCodes(entries, query).map((entry) => entry.code);

test("finds every code that starts with the digits, in the order of the list", () => {
  const expected = entries.map((entry) => entry.code).filter((code) => code.startsWith("6"));
  assert.ok(expected.length > 5);
  assert.deepEqual(search("6"), expected);
  assert.deepEqual(search("62"), ["62.01", "62.02", "62.03", "62.09"]);
});

test("accepts a code without the dot, with a comma or half typed", () => {
  for (const query of ["62.01", "6201", "62,01", " 62.01 "]) {
    assert.deepEqual(search(query), ["62.01"], query);
  }
  assert.deepEqual(search("62."), search("62"));
  assert.deepEqual(search("62.0"), search("62"));
});

test("accepts other separators inside a code", () => {
  const queries = ["62 01", "62. 01", "62-01", "62–01", "62/01", "62:01", "62_01"];
  for (const query of queries) assert.deepEqual(search(query), ["62.01"], query);
});

test("finds a full code whatever text is around it", () => {
  const queries = [
    "62.01;",
    "(62.01)",
    "62.01.0",
    "1. 62.01",
    "10. 62.01",
    "Код КВЕД 62.01",
    "КВЕД-2010: 62.01",
    "КВЕД 2010 62.01",
    "КВЕД ДК 009:2010 62.01",
    "Основний вид діяльності: 62.01",
    "62.01 Комп'ютерне програмування (основний)",
  ];
  for (const query of queries) assert.deepEqual(search(query), ["62.01"], query);
});

test("finds every code of a pasted list and nothing else", () => {
  const queries = [
    "62.01, 62.02",
    "62.02 62.01",
    "62.01,62.02",
    "6201 6202",
    "62 01, 62 02",
    "62.01, 62 02",
    "62 01, 62.02",
    "6201; 62 02",
    "1. 62.01 2. 62 02",
    "1. 62 01\n2. 62.02",
    "1. 62.01 2. 62.02",
    "1) 62.01\n2) 62.02",
    "62.01 (основний), 62.02",
    "62.01 Комп’ютерне програмування; 62.02 Консультування з питань інформатизації",
  ];
  for (const query of queries) assert.deepEqual(search(query), ["62.01", "62.02"], query);
});

test("narrows the start of a code by the words", () => {
  const codes = search("95 ремонт");
  assert.ok(codes.length > 0);
  assert.ok(codes.every((code) => code.startsWith("95")));
  assert.deepEqual(search("КВЕД-2010 95 ремонт"), codes);
});

test("does not take a longer number for a code", () => {
  for (const query of ["62.012", "62011", "12345678"]) assert.deepEqual(search(query), [], query);
});

test("tells full codes from the start of a code", () => {
  assert.deepEqual(findFullCodes("1. 62.01, 62 і 99.98"), ["62.01", "99.98"]);
  for (const query of ["", "62", "62.0", "програмування"]) {
    assert.deepEqual(findFullCodes(query), [], query);
  }
});

test("names the full codes that do not exist, each once", () => {
  assert.deepEqual(findMissingCodes(entries, "62.01, 99.98, 9998, 62 і 00.01"), ["99.98", "00.01"]);
  for (const query of ["62.01, 62.02", "99", "програмування", ""]) {
    assert.deepEqual(findMissingCodes(entries, query), [], query);
  }
});

test("does not take the year of the classifier for a code", () => {
  for (const query of ["КВЕД-2010: 62.01", "КВЕД 2010 62.01", "КВЕД ДК 009:2010 62.01"]) {
    assert.deepEqual(findFullCodes(query), ["62.01"], query);
  }
});

test("does not find digits in the middle of a code", () => {
  assert.ok(!search("01").includes("62.01"));
});

test("finds words of the title by their beginning, in any case and order", () => {
  assert.ok(search("програм").includes("62.01"));
  assert.ok(search("ПРОГРАМ комп").includes("62.01"));
  assert.deepEqual(search("ограмув"), []);
});

test("ignores apostrophes, whatever they are", () => {
  const expected = search("комп’ютерне");
  assert.ok(expected.includes("62.01"));
  for (const query of ["комп'ютерне", "компʼютерне", "комп´ютерне", "компютерне"])
    assert.deepEqual(search(query), expected);
});

test("finds every entry by its code and by its title", () => {
  for (const { code, title } of entries) {
    assert.deepEqual(search(`${code} ${title}`), [code]);
    assert.ok(search(title).includes(code), title);
  }
});

test("needs both the code and the words to match", () => {
  assert.deepEqual(search("01 програмування"), []);
});

test("finds nothing for an empty query or punctuation", () => {
  for (const query of ["", "  ", ".", "-"]) assert.deepEqual(search(query), [], query);
});

test("names the full codes that are not selected, and no words", () => {
  const selected = entries.filter(({ code }) => code === "62.01");
  assert.deepEqual(findUnselectedCodes(selected, "6201, 96.02, 99.98"), ["96.02", "99.98"]);
  assert.deepEqual(findUnselectedCodes(selected, "комп"), []);
});

test("keeps the order of codes in mixed formats", () => {
  assert.deepEqual(findFullCodes("96 02, 62.01, 8559, 62 02"), [
    "96.02",
    "62.01",
    "85.59",
    "62.02",
  ]);
});

test("names unfinished codes next to full ones", () => {
  const cases = [
    ["62.01, 96", ["62.01", "96"]],
    ["62.01, 9", ["62.01", "9"]],
    ["62.01, 96.2", ["62.01", "96.2"]],
    ["62.01, 96.021", ["62.01", "96.021"]],
    ["96, 62.01", ["62.01", "96"]],
    ["62.01, 96а", ["62.01", "96а"]],
    ["62.01, 96, 96", ["62.01", "96"]],
    ["62.01\t96", ["62.01", "96"]],
    ["96 62.01", ["62.01", "96"]],
    ["62.01, 96, 85 59", ["62.01", "85.59", "96"]],
  ] as const;
  for (const [query, expected] of cases) {
    assert.deepEqual(findUnselectedCodes([], query), expected, query);
  }
});

test("does not take list numbers, a suffix or a title for an unfinished code", () => {
  const queries = [
    "1. 62.01 2. 96.02",
    "1) 62.01\n2) 96 02",
    "1 62.01\t2 96.02",
    "10. 62.01 11. 96.02",
    "10\t62.01\n11\t96.02",
    "10\t62 01\t11\t96 02",
    "62.01 друк A4, 96.02",
    "1 – 62.01; 2 – 96.02",
    "62.01.0, 96.02.0",
    "КВЕД-2010: 62.01 Комп’ютерне програмування (основний), 96 02 Надання послуг перукарнями",
  ];
  for (const query of queries) {
    assert.deepEqual(findUnselectedCodes([], query), ["62.01", "96.02"], query);
  }
});

test("keeps the same codes when the rest of a list is parsed again", () => {
  for (const query of ["62.01, 96 02, 99.98", "62.01, 96.2, 85 59", "62.01, 96, 85.59, 47"]) {
    const rest = findUnselectedCodes([], query);
    assert.deepEqual(findUnselectedCodes([], rest.join(", ")), rest, query);
  }
});

test("does not take a date for codes", () => {
  const queries = [
    "62.01 (12.05.2020)",
    "12.05.2020 62.01",
    "62 01 з 1.12.1999 р.",
    "10. 62.01 від 31.01.2021, 01.02.2022",
  ];
  for (const query of queries) {
    assert.deepEqual(findUnselectedCodes([], query), ["62.01"], query);
    assert.deepEqual(search(query), ["62.01"], query);
  }
  assert.deepEqual(search("12.05.2020"), []);
});

test("still reads codes that only look like a part of a date", () => {
  assert.deepEqual(findFullCodes("2015"), ["20.15"]);
  assert.deepEqual(findFullCodes("01.11, 20.15"), ["01.11", "20.15"]);
  assert.deepEqual(findFullCodes("62.01.2015"), ["62.01", "20.15"]);
});
