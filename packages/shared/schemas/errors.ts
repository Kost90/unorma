import * as z from "zod/mini";

export const ApiError = z.object({
  error: z.object({
    /** One of `API_ERROR_CODES`; a plain string so new codes don't break older clients. */
    code: z.string(),
    message: z.string(),
    /** The same ID is in the API logs. */
    requestId: z.string(),
    issues: z.optional(
      z.array(
        z.object({
          path: z.array(z.union([z.string(), z.number()])),
          message: z.string(),
        }),
      ),
    ),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
