import { API_ROUTES, SuggestRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import { validateJson } from "../validation";

export const suggest = new Hono().post(API_ROUTES.suggest, validateJson(SuggestRequest), (c) => {
  // TODO(owner): ask the AI (grounded in the RAG index) for codes, respond with SuggestResponse
  return notImplemented(c);
});
