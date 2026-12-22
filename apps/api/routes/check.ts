import { API_ROUTES, CheckRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import { validateJson } from "../validation";

export const check = new Hono().post(API_ROUTES.check, validateJson(CheckRequest), (c) => {
  // TODO(owner): check single-tax eligibility for the picked codes, respond with CheckResponse
  return notImplemented(c);
});
