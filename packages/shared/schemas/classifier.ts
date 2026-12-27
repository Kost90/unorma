import * as z from "zod/mini";
import { LINK_KINDS, NACE_LEVELS } from "../constants";
import { KvedCode, NaceCode } from "./primitives";

const Title = z.string().check(z.minLength(1));

/** The shape of `data/classifier.json`. The Python twin is `models.py` in `scripts/kved-table-parser`. */
export const Classifier = z.strictObject({
  kvedCodes: z.array(z.strictObject({ code: KvedCode, title: Title })),
  /** All four levels, a parent always before its children. */
  naceCodes: z.array(
    z.strictObject({
      code: z.string().check(z.regex(/^([A-Z]|\d{2}(\.\d{1,2})?)$/)),
      level: z.enum(NACE_LEVELS),
      parentCode: z.nullable(z.string()),
      title: Title,
    }),
  ),
  links: z.array(
    z.strictObject({
      kvedCode: KvedCode,
      naceCode: NaceCode,
      mappingKind: z.enum(LINK_KINDS),
      movedActivities: z.nullable(z.string().check(z.minLength(1))),
    }),
  ),
});
export type Classifier = z.infer<typeof Classifier>;
