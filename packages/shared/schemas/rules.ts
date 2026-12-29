import * as z from "zod/mini";
import { ENTITY_TYPES, RULE_EFFECTS } from "../constants";
import { AnyNaceCode, TaxGroup } from "./primitives";

const NonBlank = z.string().check(z.regex(/\S/));

const isUnique = (values: readonly string[]) => new Set(values).size === values.length;

export const SingleTaxRuleParams = z.strictObject({
  taxGroups: z.array(TaxGroup).check(z.minLength(1)),
});
export type SingleTaxRuleParams = z.infer<typeof SingleTaxRuleParams>;

export const LegalRuleCode = z
  .strictObject({
    naceCode: AnyNaceCode,
    effect: z.enum(RULE_EFFECTS),
    /** The part of the activity the row is about; absent when it is about the whole code. */
    condition: z.optional(NonBlank),
  })
  .check(
    z.refine((code) => code.effect !== "warning" || code.condition !== undefined, {
      error: "A warning needs a condition",
      path: ["condition"],
    }),
  );
export type LegalRuleCode = z.infer<typeof LegalRuleCode>;

/** One version of a rule. The fields match the columns of `legal_rules` and `legal_rule_nace_codes`. */
export const LegalRule = z
  .strictObject({
    ruleId: NonBlank,
    version: z.int().check(z.positive()),
    topic: z.literal("single_tax"),
    entityTypes: z.array(z.enum(ENTITY_TYPES)).check(z.minLength(1)),
    params: SingleTaxRuleParams,
    title: NonBlank,
    message: NonBlank,
    legalTitle: NonBlank,
    legalUrl: z.url().check(z.regex(/^https?:\/\/\S+$/)),
    validFrom: z.iso.date(),
    validTo: z.nullable(z.iso.date()),
    codes: z.array(LegalRuleCode).check(
      z.minLength(1),
      z.refine((codes) => isUnique(codes.map((code) => code.naceCode)), "Duplicate NACE code"),
    ),
  })
  .check(
    z.refine((rule) => rule.validTo === null || rule.validTo >= rule.validFrom, {
      error: "validTo is before validFrom",
      path: ["validTo"],
    }),
  );
export type LegalRule = z.infer<typeof LegalRule>;

/** `validTo` is the last day of a version, so the next one has to start after it. */
const versionsDoNotOverlap = (rules: readonly LegalRule[]) =>
  rules.every((a, i) =>
    rules
      .slice(i + 1)
      .every(
        (b) =>
          a.ruleId !== b.ruleId ||
          (a.validTo !== null && a.validTo < b.validFrom) ||
          (b.validTo !== null && b.validTo < a.validFrom),
      ),
  );

/** The shape of `data/single-tax-rules.json`. */
export const LegalRules = z.strictObject({
  rules: z.array(LegalRule).check(
    z.refine(
      (rules) => isUnique(rules.map((rule) => `${rule.ruleId}@${rule.version}`)),
      "Duplicate rule version",
    ),
    z.refine(versionsDoNotOverlap, "Versions of one rule overlap in time"),
  ),
  /** Limits of the law that do not depend on a code. Nothing checks them: they are for the site copy. */
  conditionsWithoutCodes: z.array(z.strictObject({ legalTitle: NonBlank, text: NonBlank })),
});
export type LegalRules = z.infer<typeof LegalRules>;

export const SingleTaxRule = z.object({
  ruleId: NonBlank,
  entityTypes: z.array(z.enum(ENTITY_TYPES)),
  params: SingleTaxRuleParams,
  title: NonBlank,
  message: NonBlank,
  legalTitle: NonBlank,
  legalUrl: z.url(),
  codes: z.array(LegalRuleCode),
});
export type SingleTaxRule = z.infer<typeof SingleTaxRule>;
