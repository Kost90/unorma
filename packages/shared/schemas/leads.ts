import * as z from "zod/mini";
import { MAX_LEAD_NAME_LENGTH } from "../constants";
import { Email, text } from "./primitives";

// TODO(owner): review the lead form fields (draft).

export const LeadRequest = z
  .object({
    name: text(MAX_LEAD_NAME_LENGTH),
    phone: z.optional(z.string().check(z.trim(), z.regex(/^\+?[\d\s()-]{7,20}$/))),
    email: z.optional(Email),
    message: z.optional(text(2000)),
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
