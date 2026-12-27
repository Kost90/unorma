import { LINK_KINDS, NACE_LEVELS } from "@unorma/shared/constants";
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  index,
  pgTable,
  primaryKey,
  text,
  vector,
} from "drizzle-orm/pg-core";
import { oneOf } from "./checks";

/** Must match the output size of the embedding model; another size needs a migration. */
export const EMBEDDING_DIMENSIONS = 768;

/** Old classes, КВЕД-2010 (ДК 009:2010). */
export const kvedCodes = pgTable(
  "kved_codes",
  {
    code: text("code").primaryKey(),
    title: text("title").notNull(),
  },
  (t) => [check("kved_codes_code_format", sql`${t.code} ~ '^[0-9]{2}[.][0-9]{2}$'`)],
);

/** NACE 2.1-UA, all four levels: "A", "01", "01.1", "01.11". */
export const naceCodes = pgTable(
  "nace_codes",
  {
    code: text("code").primaryKey(),
    level: text("level", { enum: NACE_LEVELS }).notNull(),
    /** The code one level up ("01.1" for "01.11"); null for a section only. */
    parentCode: text("parent_code").references((): AnyPgColumn => naceCodes.code),
    title: text("title").notNull(),
    /** Null until it is computed. Has to be recomputed when the title or the model changes. */
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
  },
  (t) => [
    index("nace_codes_parent_code_idx").on(t.parentCode),
    check("nace_codes_level_valid", oneOf(t.level, NACE_LEVELS)),
    check(
      "nace_codes_code_format",
      sql`case ${t.level}
        when 'section' then ${t.code} ~ '^[A-Z]$'
        when 'division' then ${t.code} ~ '^[0-9]{2}$'
        when 'group' then ${t.code} ~ '^[0-9]{2}[.][0-9]$'
        when 'class' then ${t.code} ~ '^[0-9]{2}[.][0-9]{2}$'
      end`,
    ),
    // `coalesce`: a comparison with a null parent gives null, and a CHECK lets null through.
    check(
      "nace_codes_parent_by_level",
      sql`coalesce(case ${t.level}
        when 'section' then ${t.parentCode} is null
        when 'division' then ${t.parentCode} ~ '^[A-Z]$'
        when 'group' then ${t.parentCode} = left(${t.code}, 2)
        when 'class' then ${t.parentCode} = left(${t.code}, 4)
      end, false)`,
    ),
  ],
);

/** The Держстат correspondence table. An old code without rows here has no match. */
export const kvedNaceLinks = pgTable(
  "kved_nace_links",
  {
    kvedCode: text("kved_code")
      .notNull()
      .references(() => kvedCodes.code),
    naceCode: text("nace_code")
      .notNull()
      .references(() => naceCodes.code),
    /** "Тип зміни". The source gives the same value in every row of one old code. */
    mappingKind: text("mapping_kind", { enum: LINK_KINDS }).notNull(),
    /** "Опис видів діяльності, що перерозподіляються": what moves from the old code to this new one. */
    movedActivities: text("moved_activities"),
  },
  (t) => [
    primaryKey({ name: "kved_nace_links_pk", columns: [t.kvedCode, t.naceCode] }),
    index("kved_nace_links_nace_code_idx").on(t.naceCode),
    check("kved_nace_links_mapping_kind_valid", oneOf(t.mappingKind, LINK_KINDS)),
    check("kved_nace_links_nace_code_is_class", sql`${t.naceCode} ~ '^[0-9]{2}[.][0-9]{2}$'`),
  ],
);
