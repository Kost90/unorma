// Fills the dev database with a few rows per table. Safe to run again: existing rows stay as they are.
// The codes are real; the rules, people and addresses are made up.
import type { SingleTaxRuleParams } from "@unorma/shared/schemas";
import { connect } from "./client";
import { config } from "./config";
import {
  kvedCodes,
  kvedNaceLinks,
  leads,
  legalRuleNaceCodes,
  legalRules,
  naceCodes,
  subscriptions,
} from "./schema";

const KVED_CODES: (typeof kvedCodes.$inferInsert)[] = [
  {
    code: "01.11",
    title: "Вирощування зернових культур (крім рису), бобових культур і насіння олійних культур",
  },
  { code: "01.12", title: "Вирощування рису" },
  { code: "01.13", title: "Вирощування овочів і баштанних культур, коренеплодів і бульбоплодів" },
  { code: "01.14", title: "Вирощування цукрової тростини" },
  { code: "01.19", title: "Вирощування інших однорічних і дворічних культур" },
];

// Parents first: `parent_code` is a foreign key.
const NACE_CODES: (typeof naceCodes.$inferInsert)[] = [
  {
    code: "A",
    level: "section",
    title: "Сільське господарство, лісове господарство та рибне господарство",
  },
  {
    code: "01",
    level: "division",
    parentCode: "A",
    title: "Сільське господарство, мисливство та надання пов’язаних із ними послуг",
  },
  {
    code: "01.1",
    level: "group",
    parentCode: "01",
    title: "Вирощування однорічних і дворічних культур",
  },
  {
    code: "01.11",
    level: "class",
    parentCode: "01.1",
    title: "Вирощування зернових культур (крім рису), бобових культур і насіння олійних культур",
  },
  { code: "01.12", level: "class", parentCode: "01.1", title: "Вирощування рису" },
  {
    code: "01.13",
    level: "class",
    parentCode: "01.1",
    title: "Вирощування овочевих і баштанних культур, коренеплодів і бульбоплодів",
  },
  { code: "01.14", level: "class", parentCode: "01.1", title: "Вирощування цукрової тростини" },
  {
    code: "01.19",
    level: "class",
    parentCode: "01.1",
    title: "Вирощування інших однорічних і дворічних культур",
  },
];

const KVED_NACE_LINKS: (typeof kvedNaceLinks.$inferInsert)[] = [
  { kvedCode: "01.11", naceCode: "01.11", mappingKind: "one-to-one" },
  { kvedCode: "01.12", naceCode: "01.12", mappingKind: "one-to-one" },
  { kvedCode: "01.13", naceCode: "01.13", mappingKind: "one-to-one" },
  { kvedCode: "01.14", naceCode: "01.14", mappingKind: "one-to-one" },
  {
    kvedCode: "01.19",
    naceCode: "01.13",
    mappingKind: "many-to-many",
    movedActivities:
      "- вирощування коренеплодів і бульбоплодів, наприклад, брукви та мангольду (кормового буряку)",
  },
  {
    kvedCode: "01.19",
    naceCode: "01.19",
    mappingKind: "many-to-many",
    movedActivities: "- вирощування гречки на корм\n- вирощування квітів",
  },
];

type RuleSeed = Pick<
  typeof legalRules.$inferInsert,
  "ruleId" | "version" | "entityTypes" | "title" | "validFrom" | "validTo"
> & {
  params: SingleTaxRuleParams;
  codes: Omit<typeof legalRuleNaceCodes.$inferInsert, "legalRuleId">[];
};

// Not real law: the "[DEV]" titles keep these rows from being taken for it.
const RULES: RuleSeed[] = [
  {
    ruleId: "dev.blocked-class",
    version: 1,
    entityTypes: ["fop"],
    params: { taxGroups: [1, 2] },
    title: "[DEV] Код заборонено для груп 1 і 2",
    validFrom: "2027-01-01",
    validTo: "2027-06-30",
    codes: [{ naceCode: "01.11", effect: "blocked" }],
  },
  {
    ruleId: "dev.blocked-class",
    version: 2,
    entityTypes: ["fop"],
    params: { taxGroups: [1] },
    title: "[DEV] Код заборонено лише для групи 1",
    validFrom: "2027-07-01",
    codes: [{ naceCode: "01.11", effect: "blocked" }],
  },
  {
    ruleId: "dev.partial-class",
    version: 1,
    entityTypes: ["fop", "tov"],
    params: { taxGroups: [1, 2, 3] },
    title: "[DEV] Заборонено частину діяльності",
    validFrom: "2027-01-01",
    codes: [{ naceCode: "01.19", effect: "warning", condition: "лише вирощування квітів" }],
  },
  {
    ruleId: "dev.whole-group",
    version: 1,
    entityTypes: ["tov"],
    params: { taxGroups: [3] },
    title: "[DEV] Правило для всієї групи кодів",
    validFrom: "2027-01-01",
    codes: [{ naceCode: "01.1", effect: "warning", condition: "лише для експорту" }],
  },
  {
    ruleId: "dev.allowed-only",
    version: 1,
    entityTypes: ["fop"],
    params: { taxGroups: [1] },
    title: "[DEV] Дозволено лише перелічені коди",
    validFrom: "2027-01-01",
    codes: [
      { naceCode: "01.13", effect: "allowed" },
      { naceCode: "01.19", effect: "allowed", condition: "лише продаж на ринках" },
    ],
  },
];

// Fixed ids, so that a second run finds the same rows.
const devId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const CONSENTED_AT = new Date("2027-01-01T09:00:00Z");

const LEADS: (typeof leads.$inferInsert)[] = [
  { name: "Тест Перший", email: "lead1@example.com" },
  { name: "Тест Другий", phone: "+380000000002" },
  { name: "Тест Третій", phone: "+380000000003", email: "lead3@example.com" },
  { name: "Тест Четвертий", email: "lead4@example.com", message: "Який код обрати?" },
  { name: "Тест П’ятий", phone: "+380000000005", message: "Передзвоніть, будь ласка" },
].map((lead, i) => ({ ...lead, id: devId(i + 1), consentedAt: CONSENTED_AT }));

const SUBSCRIPTIONS: (typeof subscriptions.$inferInsert)[] = [
  { id: devId(1), channel: "email", email: "sub1@example.com", status: "active" },
  { id: devId(2), channel: "email", email: "sub2@example.com" },
  { id: devId(3), channel: "email", email: "sub3@example.com", status: "unsubscribed" },
  { id: devId(4), channel: "telegram" },
  { id: devId(5), channel: "telegram", telegramChatId: 1, status: "active" },
];

const { client, db } = await connect(config.devDatabaseUrl);
try {
  console.log(`Seeding ${client.host}`);
  await db.transaction(async (tx) => {
    await tx.insert(kvedCodes).values(KVED_CODES).onConflictDoNothing();
    await tx.insert(naceCodes).values(NACE_CODES).onConflictDoNothing();
    await tx.insert(kvedNaceLinks).values(KVED_NACE_LINKS).onConflictDoNothing();
    for (const { codes, ...rule } of RULES) {
      const [inserted] = await tx
        .insert(legalRules)
        .values({
          ...rule,
          topic: "single_tax",
          message: "Тестове правило, не є нормою закону",
          legalTitle: "[DEV] Тестова стаття",
          legalUrl: "https://example.com/law",
        })
        // With a target, a version that overlaps another one is an error and is not skipped.
        .onConflictDoNothing({ target: [legalRules.ruleId, legalRules.version] })
        .returning({ id: legalRules.id });
      // Nothing is returned when this version is already there, together with its codes.
      if (inserted !== undefined) {
        await tx
          .insert(legalRuleNaceCodes)
          .values(codes.map((code) => ({ ...code, legalRuleId: inserted.id })));
      }
    }
    await tx.insert(leads).values(LEADS).onConflictDoNothing();
    await tx.insert(subscriptions).values(SUBSCRIPTIONS).onConflictDoNothing();
  });
  console.log("Seed is done");
} finally {
  await client.end();
}
