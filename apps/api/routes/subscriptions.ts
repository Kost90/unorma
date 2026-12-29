import { API_ROUTES, SubscriptionRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { AppEnv } from "../types";
import { validateJson } from "../validation";

export const subscriptions = new Hono<AppEnv>().post(
  API_ROUTES.subscriptions,
  validateJson(SubscriptionRequest),
  (c) => {
    // TODO(owner): create the subscription, respond with SubscriptionResponse
    return notImplemented(c);
  },
);
