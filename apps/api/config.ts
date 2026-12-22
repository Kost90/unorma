import * as z from "zod/mini";

const EnvSchema = z.object({
  /** Release version reported by /health; set by the deploy. */
  APP_VERSION: z._default(z.string().check(z.minLength(1)), "dev"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment: ${z.prettifyError(parsed.error)}`);
}

export const config = {
  appVersion: parsed.data.APP_VERSION,
} as const;
