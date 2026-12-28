import { API_ROUTES, MappingRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import { notImplemented } from "../errors";
import type { AppEnv } from "../types";
import { validateJson } from "../validation";

export const mapping = new Hono<AppEnv>().post(
  API_ROUTES.mapping,
  validateJson(MappingRequest),
  (c) => {
    // TODO(owner): map КВЕД-2010 codes to NACE 2.1-UA candidates, respond with MappingResponse
    return notImplemented(c);
  },
);
