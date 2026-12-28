import * as z from "zod/mini";
import { Edrpou, EntityType, KvedCode, text } from "./primitives";

// TODO(owner), postponed (CLAUDE.md, "MVP scope"): review the fields of the ЄДР search contract (draft).

/** Sent as a POST body so that ПІБ (personal data) never lands in URLs or access logs. */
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

/** The РНОКПП of a ФОП is never returned. */
export const EdrEntity = z.object({
  /** For a ФОП it contains ПІБ: pass it only in request and response bodies, never in URLs or logs. */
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
