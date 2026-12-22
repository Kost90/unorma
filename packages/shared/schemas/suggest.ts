import * as z from "zod/mini";
import { LegalRef } from "./check";
import { KvedCode, NaceCode, text } from "./primitives";

// TODO(owner): review the AI suggestion contract (draft).

/** Ask the AI for NACE 2.1-UA codes when an old code has no match in the table. */
export const SuggestRequest = z.object({
  kvedCode: KvedCode,
  /** What the business actually does, in the user's words. */
  description: z.optional(text(1000)),
});
export type SuggestRequest = z.infer<typeof SuggestRequest>;

export const Suggestion = z.object({
  naceCode: NaceCode,
  title: z.string(),
  rationale: z.string(),
  /** Articles from the RAG index the suggestion is grounded in. */
  citations: z.array(LegalRef),
});
export type Suggestion = z.infer<typeof Suggestion>;

export const SuggestResponse = z.object({
  suggestions: z.array(Suggestion),
});
export type SuggestResponse = z.infer<typeof SuggestResponse>;
