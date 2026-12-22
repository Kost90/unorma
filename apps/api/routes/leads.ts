import { API_ROUTES, LeadRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import { validateJson } from "../validation";

export const leads = new Hono().post(API_ROUTES.leads, validateJson(LeadRequest), (c) => {
  // TODO(owner): store the lead, respond with LeadResponse
  return notImplemented(c);
});
