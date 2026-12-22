import { API_ROUTES, type HealthResponse } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { config } from "../config";

export const health = new Hono().get(API_ROUTES.health, (c) => {
  const body: HealthResponse = { status: "ok", version: config.appVersion };
  return c.json(body);
});
