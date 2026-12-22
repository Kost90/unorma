import * as z from "zod/mini";
import { ACTION_PLAN_STAGES, CHECK_STATUSES, MAX_CODES_PER_REQUEST } from "../constants";
import { EntityType, KvedCode, NaceCode, TaxGroup } from "./primitives";

// TODO(owner): review the check request and report contract (draft).

/** An old code together with the new codes the user picked for it. */
export const CodeSelection = z.object({
  kvedCode: KvedCode,
  naceCodes: z.array(NaceCode).check(z.minLength(1)),
});
export type CodeSelection = z.infer<typeof CodeSelection>;

export const CheckRequest = z.object({
  entityType: EntityType,
  taxGroup: TaxGroup,
  codes: z.array(CodeSelection).check(z.minLength(1), z.maxLength(MAX_CODES_PER_REQUEST)),
});
export type CheckRequest = z.infer<typeof CheckRequest>;

export const CheckStatus = z.enum(CHECK_STATUSES);
export type CheckStatus = z.infer<typeof CheckStatus>;

/** A link to the article of law a reason is based on. */
export const LegalRef = z.object({
  title: z.string(),
  url: z.url(),
});
export type LegalRef = z.infer<typeof LegalRef>;

export const CheckReason = z.object({
  message: z.string(),
  legalRef: z.optional(LegalRef),
});
export type CheckReason = z.infer<typeof CheckReason>;

export const CodeCheckResult = z.object({
  kvedCode: KvedCode,
  naceCodes: z.array(NaceCode),
  status: CheckStatus,
  reasons: z.array(CheckReason),
});
export type CodeCheckResult = z.infer<typeof CodeCheckResult>;

export const ActionPlanStage = z.object({
  stage: z.literal(ACTION_PLAN_STAGES),
  title: z.string(),
  steps: z.array(z.string()),
});
export type ActionPlanStage = z.infer<typeof ActionPlanStage>;

export const CheckResponse = z.object({
  overallStatus: CheckStatus,
  items: z.array(CodeCheckResult),
  actionPlan: z.array(ActionPlanStage),
});
export type CheckResponse = z.infer<typeof CheckResponse>;
