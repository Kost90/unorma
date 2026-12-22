import * as z from "zod/mini";

/** Error envelope returned by every API route on a non-2xx status. */
export const ApiError = z.object({
  error: z.object({
    /** One of `API_ERROR_CODES`; a plain string so new codes don't break older clients. */
    code: z.string(),
    message: z.string(),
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
