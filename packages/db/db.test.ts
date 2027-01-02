// Every write is rolled back.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import classifierJson from "@unorma/shared/data/classifier.json" with { type: "json" };
import rulesJson from "@unorma/shared/data/single-tax-rules.json" with { type: "json" };
import { Classifier, type LegalRule, LegalRules } from "@unorma/shared/schemas";
import { and, count, eq, gte, inArray, isNull, like, lte, notLike, or } from "drizzle-orm";
import { connect, type Tx } from "./client";
import { config } from "./config";
import { loadClassifier } from "./load-classifier";
import { loadLegalRules } from "./load-legal-rules";
import { createQueries, createRepository } from "./repository";
import {
  EMBEDDING_DIMENSIONS,
  kvedCodes,
  kvedNaceLinks,
  leads,
  legalRuleNaceCodes,
  legalRules,
  naceCodes,
  subscriptions,
} from "./schema";

const { client, db } = await connect(config.devDatabaseUrl);
after(() => client.end());

class Rollback extends Error {}

async function accepts(write: (tx: Tx) => Promise<unknown>) {
  await assert.rejects(
    db.transaction(async (tx) => {
      await write(tx);
      throw new Rollback();
    }),
    Rollback,
  );
}

async function rejects(write: (tx: Tx) => Promise<unknown>, code: string, constraint?: string) {
  await assert.rejects(
    db.transaction(async (tx) => {
      await write(tx);
      throw new Rollback("the database accepted the write");
    }),
    (error: unknown) => {
      // Drizzle wraps the Postgres error and keeps it in `cause`.
      const cause = error instanceof Error ? error.cause : undefined;
      assert.ok(cause instanceof Error, String(error));
      assert.equal("code" in cause ? cause.code : undefined, code);
      if (constraint !== undefined) {
        assert.equal("constraint" in cause ? cause.constraint : undefined, constraint);
      }
      return true;
    },
  );
}

const UNIQUE = "23505";
const FOREIGN_KEY = "23503";
const CHECK = "23514";
const EXCLUSION = "23P01";
const DATA_EXCEPTION = "22000";

const rule: typeof legalRules.$inferInsert = {
  ruleId: "test.rule",
  version: 1,
  topic: "single_tax",
  entityTypes: ["fop"],
  params: { taxGroups: [1] },
  title: "t",
  message: "m",
  legalTitle: "l",
  legalUrl: "https://example.com",
  validFrom: "2027-01-01",
};

const insertRule = async (tx: Tx, values: Partial<typeof rule> = {}) => {
  const [row] = await tx
    .insert(legalRules)
    .values({ ...rule, ...values })
    .returning({ id: legalRules.id });
  assert.ok(row);
  return row.id;
};

test("the seed puts at least 5 rows in every table", async () => {
  const tables = [kvedCodes, naceCodes, kvedNaceLinks, legalRules, leads, subscriptions];
  for (const table of [...tables, legalRuleNaceCodes]) {
    const [row] = await db.select({ rows: count() }).from(table);
    assert.ok(row && row.rows >= 5);
  }
});

test("an old code finds its new codes and a new code finds its old ones", async () => {
  const forward = await db
    .select({ code: kvedNaceLinks.naceCode })
    .from(kvedNaceLinks)
    .where(eq(kvedNaceLinks.kvedCode, "01.19"));
  assert.deepEqual(forward.map((r) => r.code).sort(), ["01.13", "01.19"]);

  const back = await db
    .select({ code: kvedNaceLinks.kvedCode })
    .from(kvedNaceLinks)
    .where(eq(kvedNaceLinks.naceCode, "01.13"));
  // After the full import 01.28 is here too.
  const backCodes = new Set(back.map((r) => r.code));
  assert.ok(backCodes.has("01.13") && backCodes.has("01.19"));
});

test("the repository returns the links of old codes and the rules of a day", async (t) => {
  assert.ok(config.devDatabaseUrl);
  const repository = createRepository(config.devDatabaseUrl);
  t.after(() => repository.close());

  const links = await repository.findKvedLinks(["01.19", "99.99"]);
  assert.deepEqual(
    links.map((link) => [link.kvedCode, link.naceCode, link.sectionCode]),
    [
      ["01.19", "01.13", "A"],
      ["01.19", "01.19", "A"],
    ],
  );

  assert.equal(await repository.hasKvedCodes(), true);
  assert.deepEqual(await repository.findSingleTaxRules("2026-12-31"), []);
});

test("the rules query skips superseded, expired and seeded rules", async () => {
  await accepts(async (tx) => {
    const versions = [
      { version: 1, message: "wrong", supersededAt: new Date() },
      { version: 2, message: "old", validTo: "2027-06-30" },
      { version: 3, message: "new", validFrom: "2027-07-01" },
    ];
    for (const values of versions) {
      const legalRuleId = await insertRule(tx, values);
      await tx.insert(legalRuleNaceCodes).values([
        { legalRuleId, naceCode: "01.11", effect: "blocked" },
        { legalRuleId, naceCode: "01.12", effect: "allowed", condition: "c" },
      ]);
    }
    const { findSingleTaxRules } = createQueries(tx);
    const messagesOn = async (day: string) =>
      (await findSingleTaxRules(day))
        .filter((found) => found.ruleId === rule.ruleId)
        .map((found) => found.message);
    assert.deepEqual(await messagesOn("2026-12-31"), []);
    assert.deepEqual(await messagesOn("2027-06-30"), ["old"]);
    assert.deepEqual(await messagesOn("2027-07-01"), ["new"]);

    const found = await findSingleTaxRules("2027-07-01");
    assert.ok(!found.some(({ ruleId }) => ruleId.startsWith("dev.")));
    assert.deepEqual(
      new Set(found.find(({ ruleId }) => ruleId === rule.ruleId)?.codes),
      new Set([
        { naceCode: "01.11", effect: "blocked" },
        { naceCode: "01.12", effect: "allowed", condition: "c" },
      ]),
    );
  });
});

test("the date query finds the version of the seeded rule that applies on a day", async () => {
  const versionOn = async (day: string) => {
    const rows = await db
      .select({ version: legalRules.version })
      .from(legalRules)
      .where(
        and(
          eq(legalRules.ruleId, "dev.blocked-class"),
          isNull(legalRules.supersededAt),
          lte(legalRules.validFrom, day),
          or(isNull(legalRules.validTo), gte(legalRules.validTo, day)),
        ),
      );
    return rows.map((r) => r.version);
  };
  assert.deepEqual(await versionOn("2026-12-31"), []);
  assert.deepEqual(await versionOn("2027-06-30"), [1]);
  assert.deepEqual(await versionOn("2027-07-01"), [2]);
});

test("links: rejects a repeated pair, an unknown code and a code that is not a class", async () => {
  const link = { kvedCode: "01.11", naceCode: "01.11", mappingKind: "one-to-one" } as const;
  const insert = (values: Partial<typeof kvedNaceLinks.$inferInsert>) => (tx: Tx) =>
    tx.insert(kvedNaceLinks).values({ ...link, ...values });
  await rejects(insert({}), UNIQUE, "kved_nace_links_pk");
  await rejects(
    insert({ naceCode: "99.99" }),
    FOREIGN_KEY,
    "kved_nace_links_nace_code_nace_codes_code_fk",
  );
  await rejects(
    insert({ kvedCode: "99.99" }),
    FOREIGN_KEY,
    "kved_nace_links_kved_code_kved_codes_code_fk",
  );
  await rejects(insert({ naceCode: "01.1" }), CHECK, "kved_nace_links_nace_code_is_class");
});

test("codes: rejects a lost leading zero, a wrong level and a wrong parent", async () => {
  await rejects(
    (tx) => tx.insert(kvedCodes).values({ code: "1.11", title: "t" }),
    CHECK,
    "kved_codes_code_format",
  );
  const insert = (values: typeof naceCodes.$inferInsert) => (tx: Tx) =>
    tx.insert(naceCodes).values(values);
  await rejects(
    insert({ code: "02.1", level: "class", parentCode: "01", title: "t" }),
    CHECK,
    "nace_codes_code_format",
  );
  const wrongParents: (typeof naceCodes.$inferInsert)[] = [
    { code: "B", level: "section", parentCode: "A", title: "t" },
    { code: "02", level: "division", title: "t" },
    { code: "02", level: "division", parentCode: "02", title: "t" },
    { code: "02.1", level: "group", title: "t" },
    { code: "02.1", level: "group", parentCode: "01", title: "t" },
    { code: "01.99", level: "class", title: "t" },
    { code: "01.99", level: "class", parentCode: "01", title: "t" },
    { code: "02.11", level: "class", parentCode: "01.1", title: "t" },
  ];
  for (const values of wrongParents) {
    await rejects(insert(values), CHECK, "nace_codes_parent_by_level");
  }
  await accepts(async (tx) => {
    // Codes that NACE does not have, so the test also works after the full import.
    await insert({ code: "Z", level: "section", title: "t" })(tx);
    await insert({ code: "00", level: "division", parentCode: "Z", title: "t" })(tx);
    await insert({ code: "00.1", level: "group", parentCode: "00", title: "t" })(tx);
    await insert({ code: "00.11", level: "class", parentCode: "00.1", title: "t" })(tx);
  });
});

test("embedding: takes 768 dimensions and no other size", async () => {
  const update = (size: number) => (tx: Tx) =>
    tx
      .update(naceCodes)
      .set({ embedding: Array.from({ length: size }, () => 0.1) })
      .where(eq(naceCodes.code, "01.11"));
  assert.equal(EMBEDDING_DIMENSIONS, 768);
  await accepts(update(768));
  await rejects(update(1024), DATA_EXCEPTION);
});

test("import: keeps the embedding of a code, but not when its title changes", async () => {
  const data = Classifier.parse(classifierJson);
  await accepts(async (tx) => {
    await loadClassifier(tx, data);
    const embedding = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0.1);
    const codes = ["01.11", "01.12"];
    await tx.update(naceCodes).set({ embedding }).where(inArray(naceCodes.code, codes));
    await tx.update(naceCodes).set({ title: "old" }).where(eq(naceCodes.code, "01.12"));
    await loadClassifier(tx, data);
    const rows = await tx
      .select({ code: naceCodes.code, title: naceCodes.title, embedding: naceCodes.embedding })
      .from(naceCodes)
      .where(inArray(naceCodes.code, codes))
      .orderBy(naceCodes.code);
    assert.deepEqual(
      rows.map((row) => [row.code, row.embedding !== null]),
      [
        ["01.11", true],
        ["01.12", false],
      ],
    );
    assert.equal(rows[1]?.title, "Вирощування рису");
  });
});

test("rules: keeps one row per version, and versions do not overlap", async () => {
  await rejects(
    async (tx) => {
      await insertRule(tx, { validTo: "2027-06-30" });
      await insertRule(tx, { validFrom: "2027-07-01" });
    },
    UNIQUE,
    "legal_rules_rule_id_version_key",
  );
  await rejects(
    async (tx) => {
      await insertRule(tx);
      await insertRule(tx, { version: 2 });
    },
    EXCLUSION,
    "legal_rules_versions_do_not_overlap",
  );
  await rejects(
    async (tx) => {
      await insertRule(tx, { validTo: "2027-06-30" });
      // `valid_to` is the last day a version applies, so the next one starts a day later.
      await insertRule(tx, { version: 2, validFrom: "2027-06-30" });
    },
    EXCLUSION,
    "legal_rules_versions_do_not_overlap",
  );
  await accepts(async (tx) => {
    const id = await insertRule(tx);
    await tx.update(legalRules).set({ validTo: "2027-06-30" }).where(eq(legalRules.id, id));
    await insertRule(tx, { version: 2, validFrom: "2027-07-01" });
  });
});

test("rules: a superseded version makes room for a corrected one with the same dates", async () => {
  await accepts(async (tx) => {
    const id = await insertRule(tx);
    await tx.update(legalRules).set({ supersededAt: new Date() }).where(eq(legalRules.id, id));
    await insertRule(tx, { version: 2 });
  });
  await rejects(
    async (tx) => {
      const id = await insertRule(tx);
      await tx.update(legalRules).set({ supersededAt: new Date() }).where(eq(legalRules.id, id));
      await insertRule(tx, { version: 2 });
      await tx.update(legalRules).set({ supersededAt: null }).where(eq(legalRules.id, id));
    },
    EXCLUSION,
    "legal_rules_versions_do_not_overlap",
  );
});

// Starts without the loaded rules: dev can have other versions of them than the file on this branch.
async function withImportedRules(
  check: (tx: Tx, load: (...versions: LegalRule[]) => ReturnType<typeof loadLegalRules>) => unknown,
) {
  const { rules } = LegalRules.parse(rulesJson);
  await accepts(async (tx) => {
    const loaded = tx
      .select({ id: legalRules.id })
      .from(legalRules)
      .where(notLike(legalRules.ruleId, "dev.%"));
    await tx.delete(legalRuleNaceCodes).where(inArray(legalRuleNaceCodes.legalRuleId, loaded));
    await tx.delete(legalRules).where(notLike(legalRules.ruleId, "dev.%"));
    await loadClassifier(tx, Classifier.parse(classifierJson));
    await check(tx, (...versions) => loadLegalRules(tx, [...rules, ...versions]));
  });
}

const fileRule: LegalRule = {
  ruleId: "test.imported",
  version: 1,
  topic: "single_tax",
  entityTypes: ["fop", "tov"],
  params: { taxGroups: [1, 2] },
  title: "t",
  message: "m",
  legalTitle: "l",
  legalUrl: "https://example.com",
  validFrom: "2027-01-01",
  validTo: null,
  codes: [
    { naceCode: "01.11", effect: "blocked" },
    { naceCode: "01.12", effect: "warning", condition: "c" },
  ],
};

const key = (version: number) => `${fileRule.ruleId}@${version}`;

const importedVersions = (tx: Tx) =>
  tx
    .select({
      version: legalRules.version,
      validTo: legalRules.validTo,
      supersededAt: legalRules.supersededAt,
    })
    .from(legalRules)
    .where(eq(legalRules.ruleId, fileRule.ruleId))
    .orderBy(legalRules.version);

test("rules import: a second run changes nothing and leaves the seeded rules alone", async () => {
  await withImportedRules(async (tx, load) => {
    const devRules = () =>
      tx.select().from(legalRules).where(like(legalRules.ruleId, "dev.%")).orderBy(legalRules.id);
    const before = await devRules();
    await load(fileRule);
    const total = LegalRules.parse(rulesJson).rules.length + 1;
    assert.deepEqual(await load(fileRule), {
      inserted: [],
      closed: [],
      superseded: [],
      unchanged: total,
    });
    assert.ok(before.length > 0);
    assert.deepEqual(await devRules(), before);
  });
});

test("rules import: refuses to change, reopen or lose a loaded version", async () => {
  await withImportedRules(async (tx, load) => {
    const closed = { ...fileRule, validTo: "2027-06-30" };
    await load(closed);
    const [first, ...rest] = fileRule.codes;
    assert.ok(first);
    for (const changed of [
      { ...closed, title: "other" },
      { ...closed, message: "other" },
      { ...closed, legalTitle: "other" },
      { ...closed, legalUrl: "https://example.com/other" },
      { ...closed, entityTypes: ["fop" as const] },
      { ...closed, validFrom: "2027-01-02" },
      { ...closed, codes: [{ ...first, effect: "allowed" as const }, ...rest] },
      { ...closed, params: { taxGroups: [1 as const] } },
      { ...closed, codes: rest },
      { ...closed, codes: [{ ...first, condition: "new" }, ...rest] },
      { ...closed, validTo: "2027-07-31" },
      fileRule,
    ]) {
      await assert.rejects(load(changed), /already loaded with other content/);
    }
    await assert.rejects(load(), /neither it nor newer versions/);
    assert.deepEqual(await importedVersions(tx), [
      { version: 1, validTo: "2027-06-30", supersededAt: null },
    ]);
  });
});

test("rules import: closes a version and adds the next one", async () => {
  await withImportedRules(async (tx, load) => {
    await load(fileRule);
    const next = { ...fileRule, version: 2, validFrom: "2027-07-01" };
    const result = await load({ ...fileRule, validTo: "2027-06-30" }, next);
    assert.deepEqual([result.closed, result.inserted, result.superseded], [[key(1)], [key(2)], []]);
    assert.deepEqual(await importedVersions(tx), [
      { version: 1, validTo: "2027-06-30", supersededAt: null },
      { version: 2, validTo: null, supersededAt: null },
    ]);
  });
});

test("rules import: a version replaced in the file is superseded and cannot come back", async () => {
  await withImportedRules(async (tx, load) => {
    await load(fileRule);
    const corrected = { ...fileRule, version: 2, message: "corrected" };
    const result = await load(corrected);
    assert.deepEqual([result.closed, result.inserted, result.superseded], [[], [key(2)], [key(1)]]);
    const versions = await importedVersions(tx);
    assert.deepEqual(
      versions.map((row) => [row.version, row.supersededAt !== null]),
      [
        [1, true],
        [2, false],
      ],
    );
    assert.equal((await load(corrected)).superseded.length, 0);
    await assert.rejects(load(fileRule, corrected), /is superseded/);
  });
});

test("rules import: refuses to drop a version when some of its dates stay without a rule", async () => {
  await withImportedRules(async (_tx, load) => {
    await load(fileRule);
    const next = { ...fileRule, version: 2, validFrom: "2027-07-01" };
    // The law changed, and v1 was edited into v2 instead of being closed.
    await assert.rejects(load(next), /for all its dates/);
    const closed = { ...fileRule, validTo: "2027-06-30" };
    await load(closed, next);
    // A clean-up of the history.
    await assert.rejects(load(next), /for all its dates/);
    const gap = { ...closed, version: 3, validTo: "2027-06-29" };
    await assert.rejects(load(gap, next), /for all its dates/);
    const parts = [
      { ...closed, version: 3, validTo: "2027-03-31" },
      { ...closed, version: 4, validFrom: "2027-04-01" },
    ];
    assert.deepEqual((await load(...parts, next)).superseded, [key(1)]);
  });
});

test("rules import: names the missing codes when the classifier is not loaded", async () => {
  await withImportedRules(async (_tx, load) => {
    const unknown = { ...fileRule, codes: [{ naceCode: "99.99", effect: "blocked" as const }] };
    await assert.rejects(load(unknown), /99\.99: run `pnpm db-import` first/);
  });
});

test("rules: rejects a wrong period, an empty entity list and a link without a scheme", async () => {
  await rejects(
    (tx) => insertRule(tx, { validTo: "2026-12-31" }),
    CHECK,
    "legal_rules_period_valid",
  );
  await rejects(
    (tx) => insertRule(tx, { entityTypes: [] }),
    CHECK,
    "legal_rules_entity_types_valid",
  );
  await rejects(
    (tx) => insertRule(tx, { legalUrl: "zakon.rada.gov.ua" }),
    CHECK,
    "legal_rules_legal_url_format",
  );
});

test("rule codes: a warning needs a condition, a rule with codes cannot be deleted", async () => {
  await rejects(
    async (tx) => {
      const legalRuleId = await insertRule(tx);
      await tx
        .insert(legalRuleNaceCodes)
        .values({ legalRuleId, naceCode: "01.11", effect: "warning" });
    },
    CHECK,
    "legal_rule_nace_codes_warning_has_condition",
  );
  await rejects(
    async (tx) => {
      const legalRuleId = await insertRule(tx);
      await tx
        .insert(legalRuleNaceCodes)
        .values({ legalRuleId, naceCode: "01.11", effect: "warning", condition: " " });
    },
    CHECK,
    "legal_rule_nace_codes_condition_not_blank",
  );
  await rejects(
    (tx) => tx.delete(legalRules).where(eq(legalRules.ruleId, "dev.blocked-class")),
    FOREIGN_KEY,
    "legal_rule_nace_codes_legal_rule_id_legal_rules_id_fk",
  );
});

test("leads: needs a phone or an email", async () => {
  await rejects(
    (tx) => tx.insert(leads).values({ name: "t", consentedAt: new Date() }),
    CHECK,
    "leads_has_contact",
  );
});

test("subscriptions: a Telegram chat has one row, whatever it sends and however often", async () => {
  await accepts(async (tx) => {
    // The largest id that Telegram may give, 52 bits.
    const chatId = 2 ** 52 - 1;
    const { activateTelegramSubscription, deactivateTelegramSubscription } = createQueries(tx);
    const find = (id: number) =>
      tx
        .select({ channel: subscriptions.channel, status: subscriptions.status })
        .from(subscriptions)
        .where(eq(subscriptions.telegramChatId, id));
    const active = [{ channel: "telegram", status: "active" }];

    await deactivateTelegramSubscription(chatId);
    assert.deepEqual(await find(chatId), []);

    await activateTelegramSubscription(chatId);
    await activateTelegramSubscription(chatId);
    assert.deepEqual(await find(chatId), active);

    await activateTelegramSubscription(chatId - 1);
    await deactivateTelegramSubscription(chatId);
    assert.deepEqual(await find(chatId), [{ channel: "telegram", status: "unsubscribed" }]);
    assert.deepEqual(await find(chatId - 1), active);

    await activateTelegramSubscription(chatId);
    assert.deepEqual(await find(chatId), active);
  });
});

test("subscriptions: one per email in any case, the address matches the channel", async () => {
  const insert = (values: typeof subscriptions.$inferInsert) => (tx: Tx) =>
    tx.insert(subscriptions).values(values);
  await rejects(
    insert({ channel: "email", email: "SUB1@example.com" }),
    UNIQUE,
    "subscriptions_email_key",
  );
  await rejects(insert({ channel: "email" }), CHECK, "subscriptions_address_by_channel");
  await rejects(
    insert({ channel: "telegram", status: "active" }),
    CHECK,
    "subscriptions_address_by_channel",
  );
});
