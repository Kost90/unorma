import { PostgresUrl } from "@unorma/shared";
import * as z from "zod/mini";

type Env = Readonly<Record<string, string | undefined>>;
type FetchParameters = (names: string[]) => Promise<ReadonlyMap<string, string>>;

/** In the Lambda, <KEY>_PARAM holds the Parameter Store name of each key. Locally <KEY> holds the value. */
const SecretsSchema = z.object({
  DATABASE_URL: PostgresUrl,
  TURNSTILE_SECRET_KEY: z.string().check(z.minLength(1)),
  TELEGRAM_WEBHOOK_SECRET: z.string().check(z.regex(/^[A-Za-z0-9_-]{32,256}$/)),
});

/** Keys with another name in .env. DATABASE_URL itself is ignored, so a production URL cannot get in by mistake. */
const LOCAL_NAMES: Readonly<Record<string, string>> = {
  DATABASE_URL: "DEV_DATABASE_URL",
} satisfies Partial<Record<keyof z.infer<typeof SecretsSchema>, string>>;

const ConfigSchema = z.extend(SecretsSchema, {
  APP_VERSION: z._default(z.string().check(z.minLength(1)), "dev"),
});

export type Config = Awaited<ReturnType<typeof loadConfig>>;

export async function loadConfig(env: Env, fetchParameters: FetchParameters) {
  const sources = Object.keys(SecretsSchema.shape).map((key) => {
    const parameter = env[`${key}_PARAM`];
    return { key, parameter, localName: LOCAL_NAMES[key] ?? key };
  });
  const parameters = sources.flatMap(({ parameter }) => parameter ?? []);
  const values =
    parameters.length > 0 ? await fetchParameters(parameters) : new Map<string, string>();
  const secrets = Object.fromEntries(
    sources.map(({ key, parameter, localName }) => [
      key,
      parameter === undefined ? env[localName] : values.get(parameter),
    ]),
  );

  const parsed = ConfigSchema.safeParse({ ...env, ...secrets });
  if (!parsed.success) {
    const origins = sources
      .map(({ key, parameter, localName }) =>
        parameter === undefined
          ? `${key} from ${localName}, ${key}_PARAM is not set`
          : `${key} from ${parameter}`,
      )
      .join("; ");
    throw new Error(`Invalid configuration (${origins}): ${z.prettifyError(parsed.error)}`);
  }
  return {
    appVersion: parsed.data.APP_VERSION,
    databaseUrl: parsed.data.DATABASE_URL,
    turnstileSecretKey: parsed.data.TURNSTILE_SECRET_KEY,
    telegramWebhookSecret: parsed.data.TELEGRAM_WEBHOOK_SECRET,
  } as const;
}
