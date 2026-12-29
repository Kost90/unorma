import { rulesDateFor } from "@unorma/rules";
import { API_ROUTES, MappingRequest } from "@unorma/shared";
import { Hono } from "hono/tiny";
import type { Config } from "../../config/load-config";
import { MissingDataError } from "../../errors";
import type { GetRepository } from "../../lib/repository";
import type { AppEnv } from "../../lib/types";
import { validateJson } from "../../lib/validation";
import { turnstile } from "../../middleware/turnstile";
import { toMappingResponse } from "./mapping-response";

export const mapping = (config: Config, getRepository: GetRepository) =>
  new Hono<AppEnv>().post(
    API_ROUTES.mapping,
    validateJson(MappingRequest),
    turnstile(config.turnstileSecretKey),
    async (c) => {
      const codes = [...new Set(c.req.valid("json").kvedCodes)];
      const rulesDate = rulesDateFor(new Date());
      const repository = await getRepository();
      const rows = await repository.findKvedLinks(codes);
      if (rows.length === 0) {
        if (!(await repository.hasKvedCodes())) throw new MissingDataError("kved_codes");
        return c.json(toMappingResponse(codes, [], [], rulesDate));
      }
      const rules = await repository.findSingleTaxRules(rulesDate);
      // Without rules every activity would look allowed.
      if (rules.length === 0) throw new MissingDataError("legal_rules");
      return c.json(toMappingResponse(codes, rows, rules, rulesDate));
    },
  );
