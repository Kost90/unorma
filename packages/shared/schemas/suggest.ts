import * as z from "zod/mini";
import { LegalRef } from "./check";
import { KvedCode, NaceCode, text } from "./primitives";

// TODO(owner): review the AI suggestion contract (draft).

export const SuggestRequest = z.object({
  kvedCode: KvedCode,
  description: z.optional(text(1000)),
});
export type SuggestRequest = z.infer<typeof SuggestRequest>;

export const Suggestion = z.object({
  naceCode: NaceCode,
  title: z.string(),
  rationale: z.string(),
  citations: z.array(LegalRef),
});
export type Suggestion = z.infer<typeof Suggestion>;

export const SuggestResponse = z.object({
  suggestions: z.array(Suggestion),
});
export type SuggestResponse = z.infer<typeof SuggestResponse>;
