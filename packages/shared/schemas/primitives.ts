import * as z from "zod/mini";
import { ENTITY_TYPES, SINGLE_TAX_GROUPS } from "../constants";

export const KvedCode = z.string().check(z.trim(), z.regex(/^\d{2}\.\d{2}$/));
export type KvedCode = z.infer<typeof KvedCode>;

// TODO(owner): confirm the NACE 2.1-UA code format against order No. 191; "NN.NN" is a draft.
export const NaceCode = z.string().check(z.trim(), z.regex(/^\d{2}\.\d{2}$/));
export type NaceCode = z.infer<typeof NaceCode>;

/** A code of any level, from a section ("A") to a class ("01.11"). */
export const AnyNaceCode = z.string().check(z.regex(/^([A-Z]|\d{2}(\.\d{1,2})?)$/));
export type AnyNaceCode = z.infer<typeof AnyNaceCode>;

export const Edrpou = z.string().check(z.trim(), z.regex(/^\d{8}$/));
export type Edrpou = z.infer<typeof Edrpou>;

export const EntityType = z.enum(ENTITY_TYPES);
export type EntityType = z.infer<typeof EntityType>;

export const TaxGroup = z.literal(SINGLE_TAX_GROUPS);
export type TaxGroup = z.infer<typeof TaxGroup>;

export const Email = z.pipe(z.string().check(z.trim()), z.email());
export type Email = z.infer<typeof Email>;

export const text = (max: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(max));
