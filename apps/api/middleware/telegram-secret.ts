import { createHash, timingSafeEqual } from "node:crypto";
import { API_ERROR_CODES } from "@unorma/shared";
import { defineMiddleware } from "hono/handler";
import { errorResponse } from "../errors";
import type { AppEnv } from "../lib/types";

const SECRET_HEADER = "X-Telegram-Bot-Api-Secret-Token";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

export const telegramSecret = (secret: string) => {
  const expected = sha256(secret);

  return defineMiddleware<AppEnv>(async (c, next) => {
    const received = c.req.header(SECRET_HEADER);

    if (received === undefined || !timingSafeEqual(sha256(received), expected)) {
      return errorResponse(c, 401, API_ERROR_CODES.rejected, "Невірний секрет");
    }
    return next();
  });
};
