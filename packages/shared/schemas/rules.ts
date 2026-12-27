import * as z from "zod/mini";
import { TaxGroup } from "./primitives";

/** `params` of a legal rule on the "single_tax" topic: the groups the rule applies to. */
export const SingleTaxRuleParams = z.object({
  taxGroups: z.array(TaxGroup).check(z.minLength(1)),
});
export type SingleTaxRuleParams = z.infer<typeof SingleTaxRuleParams>;
