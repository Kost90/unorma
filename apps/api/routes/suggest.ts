import { API_ROUTES, SuggestRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { Config } from "../load-config";
import { turnstile } from "../middleware/turnstile";
import type { AppEnv } from "../types";
import { validateJson } from "../validation";

export const suggest = (config: Config) =>
  new Hono<AppEnv>().post(
    API_ROUTES.suggest,
    validateJson(SuggestRequest),
    turnstile(config.turnstileSecretKey),
    (c) => {
      // TODO(owner): ask the AI (grounded in the RAG index) for codes, respond with SuggestResponse
      return notImplemented(c);
    },
  );
