import { API_ROUTES, EdrSearchRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { AppEnv } from "../types";
import { validateJson } from "../validation";

export const edr = new Hono<AppEnv>().post(
  API_ROUTES.edrSearch,
  validateJson(EdrSearchRequest),
  (c) => {
    // TODO(owner), postponed (CLAUDE.md, "MVP scope"): search the ЄДР by ПІБ or ЄДРПОУ,
    // respond with EdrSearchResponse
    return notImplemented(c);
  },
);
