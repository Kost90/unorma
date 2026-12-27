import { ENTITY_TYPES, RULE_EFFECTS, RULE_TOPICS } from "@unorma/shared/constants";
import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { literals, oneOf } from "./checks";
import { naceCodes } from "./classifier";

/**
 * Queries that pick the rules for a check must skip rows with `superseded_at`.
 * The exclusion constraint `legal_rules_versions_do_not_overlap` exists only in the SQL of migration
 * 0002: Drizzle cannot describe it.
 */
export const legalRules = pgTable(
  "legal_rules",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    /** The rule itself, the same in all its versions, e.g. "single-tax.real-estate-agents". */
    ruleId: text("rule_id").notNull(),
    version: integer("version").notNull(),
    topic: text("topic", { enum: RULE_TOPICS }).notNull(),
    entityTypes: text("entity_types", { enum: ENTITY_TYPES }).array().notNull(),
    /** Conditions of the topic. Not checked by Postgres: parse them with the topic's Zod schema. */
    params: jsonb("params").$type<unknown>().notNull(),
    title: text("title").notNull(),
    message: text("message").notNull(),
    legalTitle: text("legal_title").notNull(),
    legalUrl: text("legal_url").notNull(),
    validFrom: date("valid_from").notNull(),
    /** Last day the version applies; null while it has no end date. */
    validTo: date("valid_to"),
    supersededAt: timestamp("superseded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("legal_rules_rule_id_version_key").on(t.ruleId, t.version),
    check("legal_rules_version_positive", sql`${t.version} >= 1`),
    check("legal_rules_topic_valid", oneOf(t.topic, RULE_TOPICS)),
    check(
      "legal_rules_entity_types_valid",
      sql`cardinality(${t.entityTypes}) > 0 and ${t.entityTypes} <@ array[${literals(ENTITY_TYPES)}]::text[]`,
    ),
    check("legal_rules_params_is_object", sql`jsonb_typeof(${t.params}) = 'object'`),
    check("legal_rules_period_valid", sql`${t.validTo} >= ${t.validFrom}`),
    check("legal_rules_legal_url_format", sql`${t.legalUrl} ~ '^https?://[^[:space:]]+$'`),
  ],
);

/** A code of an upper level covers every class below it. */
export const legalRuleNaceCodes = pgTable(
  "legal_rule_nace_codes",
  {
    legalRuleId: bigint("legal_rule_id", { mode: "number" })
      .notNull()
      .references(() => legalRules.id),
    naceCode: text("nace_code")
      .notNull()
      .references(() => naceCodes.code),
    effect: text("effect", { enum: RULE_EFFECTS }).notNull(),
    /** The part of the activity the row is about; null when it is about the whole code. */
    condition: text("condition"),
  },
  (t) => [
    primaryKey({ name: "legal_rule_nace_codes_pk", columns: [t.legalRuleId, t.naceCode] }),
    index("legal_rule_nace_codes_nace_code_idx").on(t.naceCode),
    check("legal_rule_nace_codes_effect_valid", oneOf(t.effect, RULE_EFFECTS)),
    check(
      "legal_rule_nace_codes_warning_has_condition",
      sql`${t.effect} <> 'warning' or ${t.condition} is not null`,
    ),
    check("legal_rule_nace_codes_condition_not_blank", sql`${t.condition} ~ '[^[:space:]]'`),
  ],
);
