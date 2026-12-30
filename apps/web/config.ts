import * as z from "zod/mini";

const PublicConfig = z.object({
  apiUrl: z.url(),
  turnstileSiteKey: z.string().check(z.minLength(1)),
});

// Each variable by its full name: Next.js does not inline `process.env` as an object.
export const config = PublicConfig.parse({
  apiUrl: process.env.NEXT_PUBLIC_API_URL,
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
});
