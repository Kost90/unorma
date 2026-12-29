import { API_ROUTES, CheckRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { AppEnv } from "../lib/types";
import { validateJson } from "../lib/validation";

export const check = new Hono<AppEnv>().post(API_ROUTES.check, validateJson(CheckRequest), (c) => {
  // TODO(owner): check single-tax eligibility for the picked codes, respond with CheckResponse
  return notImplemented(c);
});
