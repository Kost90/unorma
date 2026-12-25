import * as z from "zod/mini";
import { Edrpou, EntityType, KvedCode, text } from "./primitives";

// TODO(owner): review the fields of the ЄДР search contract (draft).

/**
 * Search by ПІБ or ЄДРПОУ. Sent as a POST body so ПІБ (personal data) never lands in URLs
 * or API Gateway access logs.
 */
export const EdrSearchRequest = z.object({
  query: text(200),
});
export type EdrSearchRequest = z.infer<typeof EdrSearchRequest>;

export const EdrActivity = z.object({
  kvedCode: KvedCode,
  title: z.string(),
  isPrimary: z.boolean(),
});
export type EdrActivity = z.infer<typeof EdrActivity>;

/** A ФОП or ТОВ found in the ЄДР. The РНОКПП of a ФОП is never returned. */
export const EdrEntity = z.object({
  /**
   * Internal id of the ЄДР record, used to refer back to it. For a ФОП it contains ПІБ (personal
   * data): pass it only in request and response bodies, never in URLs or logs.
   */
  id: z.string(),
  entityType: EntityType,
  name: z.string(),
  /** Present for legal entities (ТОВ) only. */
  edrpou: z.optional(Edrpou),
  activities: z.array(EdrActivity),
});
export type EdrEntity = z.infer<typeof EdrEntity>;

export const EdrSearchResponse = z.object({
  items: z.array(EdrEntity),
});
export type EdrSearchResponse = z.infer<typeof EdrSearchResponse>;
