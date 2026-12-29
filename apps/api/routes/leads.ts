import { API_ROUTES, LeadRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { Config } from "../load-config";
import { turnstile } from "../middleware/turnstile";
import type { AppEnv } from "../types";
import { validateJson } from "../validation";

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
