import { API_ROUTES, type HealthResponse } from "@unorma/shared";
import { Hono } from "hono/tiny";
import type { Config } from "../config/load-config";
import type { AppEnv } from "../lib/types";

export const health = (config: Config) =>
  new Hono<AppEnv>().get(API_ROUTES.health, (c) => {
    const body: HealthResponse = { status: "ok", version: config.appVersion };
    return c.json(body);
  });
