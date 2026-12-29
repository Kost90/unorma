import { API_ROUTES, LeadRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import type { Config } from "../config/load-config";
import { notImplemented } from "../errors";
import type { AppEnv } from "../lib/types";
import { validateJson } from "../lib/validation";
import { turnstile } from "../middleware/turnstile";

export const leads = (config: Config) =>
  new Hono<AppEnv>().post(
    API_ROUTES.leads,
    validateJson(LeadRequest),
    turnstile(config.turnstileSecretKey),
    (c) => {
      // TODO(owner): store the lead, respond with LeadResponse
      return notImplemented(c);
    },
  );
