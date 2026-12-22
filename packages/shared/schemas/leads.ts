import * as z from "zod/mini";
import { Email, text } from "./primitives";

// TODO(owner): review the lead form fields (draft).

/** Request for help from a lawyer. At least one of phone or email is required. */
export const LeadRequest = z
  .object({
    name: text(200),
    phone: z.optional(z.string().check(z.trim(), z.regex(/^\+?[\d\s()-]{7,20}$/))),
    email: z.optional(Email),
    message: z.optional(text(2000)),
    /** Consent to the processing of personal data. */
    consent: z.literal(true),
  })
  .check(
    z.refine((lead) => lead.phone !== undefined || lead.email !== undefined, {
      message: "Вкажіть телефон або email",
      path: ["phone"],
    }),
  );
export type LeadRequest = z.infer<typeof LeadRequest>;

export const LeadResponse = z.object({
  id: z.string(),
});
export type LeadResponse = z.infer<typeof LeadResponse>;
