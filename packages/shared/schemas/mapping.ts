import * as z from "zod/mini";
import { FINDING_REASONS, MAPPING_KINDS, MAX_CODES_PER_REQUEST } from "../constants";
import { CheckStatus, LegalRef } from "./check";
import { EntityType, KvedCode, NaceCode, TaxGroup } from "./primitives";

// TODO(owner): review the mapping contract (draft).

export const MappingRequest = z.object({
  kvedCodes: z.array(KvedCode).check(z.minLength(1), z.maxLength(MAX_CODES_PER_REQUEST)),
});
export type MappingRequest = z.infer<typeof MappingRequest>;

export const MappingKind = z.enum(MAPPING_KINDS);
export type MappingKind = z.infer<typeof MappingKind>;

export const RuleFinding = z.object({
  /** Points to `MappingResponse.rules`. */
  ruleId: z.string(),
  status: z.enum(["warning", "blocked"]),
  reason: z.enum(FINDING_REASONS),
  /**
   * The part of the activity the rule is about; absent when it is about the whole code. With
   * "partly-allowed" it is the only permitted part, otherwise the forbidden one.
   */
  condition: z.optional(z.string()),
});
export type RuleFinding = z.infer<typeof RuleFinding>;

export const SingleTaxVerdict = z.object({
  entityType: EntityType,
  taxGroup: TaxGroup,
  status: CheckStatus,
  findings: z.array(RuleFinding),
});
export type SingleTaxVerdict = z.infer<typeof SingleTaxVerdict>;

export const NaceCandidate = z.object({
  naceCode: NaceCode,
  title: z.string(),
  /** What this new code takes from the old one; null when the source does not describe it. */
  movedActivities: z.nullable(z.string()),
  singleTax: z.array(SingleTaxVerdict),
});
export type NaceCandidate = z.infer<typeof NaceCandidate>;

export const KvedMapping = z.object({
  kvedCode: KvedCode,
  /** Null when КВЕД-2010 has no such code. */
  title: z.nullable(z.string()),
  kind: MappingKind,
  candidates: z.array(NaceCandidate),
});
export type KvedMapping = z.infer<typeof KvedMapping>;

export const RuleInfo = z.object({
  ruleId: z.string(),
  title: z.string(),
  message: z.string(),
  legalRef: LegalRef,
});

export const MappingResponse = z.object({
  /** The day the rules are taken for. */
  rulesDate: z.iso.date(),
  items: z.array(KvedMapping),
  /** Only the rules the findings refer to, each once. */
  rules: z.array(RuleInfo),
});
export type MappingResponse = z.infer<typeof MappingResponse>;
