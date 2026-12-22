import * as z from "zod/mini";
import { ENTITY_TYPES, SINGLE_TAX_GROUPS } from "../constants";

/** КВЕД-2010 (ДК 009:2010) class code, e.g. "62.01". */
export const KvedCode = z.string().check(z.trim(), z.regex(/^\d{2}\.\d{2}$/));
export type KvedCode = z.infer<typeof KvedCode>;

/** NACE 2.1-UA class code. */
// TODO(owner): confirm the NACE 2.1-UA code format against order No. 191; "NN.NN" is a draft.
export const NaceCode = z.string().check(z.trim(), z.regex(/^\d{2}\.\d{2}$/));
export type NaceCode = z.infer<typeof NaceCode>;

/** ЄДРПОУ code of a legal entity (8 digits). */
export const Edrpou = z.string().check(z.trim(), z.regex(/^\d{8}$/));
export type Edrpou = z.infer<typeof Edrpou>;

export const EntityType = z.enum(ENTITY_TYPES);
export type EntityType = z.infer<typeof EntityType>;

export const TaxGroup = z.literal(SINGLE_TAX_GROUPS);
export type TaxGroup = z.infer<typeof TaxGroup>;

/** Email, trimmed before it is validated. */
export const Email = z.pipe(z.string().check(z.trim()), z.email());
export type Email = z.infer<typeof Email>;

/** Non-empty trimmed text with an upper bound, for free-form user input. */
export const text = (max: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(max));
