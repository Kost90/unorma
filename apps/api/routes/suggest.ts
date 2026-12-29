import { API_ROUTES, SuggestRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import type { Config } from "../config/load-config";
import { notImplemented } from "../errors";
import type { AppEnv } from "../lib/types";
import { validateJson } from "../lib/validation";
import { turnstile } from "../middleware/turnstile";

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
