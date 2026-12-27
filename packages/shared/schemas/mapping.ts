import * as z from "zod/mini";
import { MAPPING_KINDS, MAX_CODES_PER_REQUEST } from "../constants";
import { KvedCode, NaceCode } from "./primitives";

// TODO(owner): review the mapping contract (draft).

export const MappingRequest = z.object({
  kvedCodes: z.array(KvedCode).check(z.minLength(1), z.maxLength(MAX_CODES_PER_REQUEST)),
});
export type MappingRequest = z.infer<typeof MappingRequest>;

export const NaceCandidate = z.object({
  naceCode: NaceCode,
  title: z.string(),
});
export type NaceCandidate = z.infer<typeof NaceCandidate>;

export const MappingKind = z.enum(MAPPING_KINDS);
export type MappingKind = z.infer<typeof MappingKind>;

/**
 * One old code and its NACE 2.1-UA candidates: one for "one-to-one" and "many-to-one", several for
 * "one-to-many" and "many-to-many", none for "not-found".
 */
export const KvedMapping = z.object({
  kvedCode: KvedCode,
  kind: MappingKind,
  candidates: z.array(NaceCandidate),
});
export type KvedMapping = z.infer<typeof KvedMapping>;

export const MappingResponse = z.object({
  items: z.array(KvedMapping),
});
export type MappingResponse = z.infer<typeof MappingResponse>;
