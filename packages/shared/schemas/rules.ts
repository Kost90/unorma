import * as z from "zod/mini";
import { TaxGroup } from "./primitives";

export const SingleTaxRuleParams = z.object({
  taxGroups: z.array(TaxGroup).check(z.minLength(1)),
});
export type SingleTaxRuleParams = z.infer<typeof SingleTaxRuleParams>;
