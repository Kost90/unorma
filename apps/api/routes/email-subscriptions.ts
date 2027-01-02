import { API_ROUTES, EmailSubscriptionRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { AppEnv } from "../lib/types";
import { validateJson } from "../lib/validation";

export const emailSubscriptions = new Hono<AppEnv>().post(
  API_ROUTES.emailSubscriptions,
  validateJson(EmailSubscriptionRequest),
  (c) => {
    // TODO(owner): create the email subscription, respond with SubscriptionResponse
    return notImplemented(c);
  },
);
