import { API_ERROR_CODES } from "@unorma/shared";
import { defineMiddleware } from "hono/handler";
import { expandIPv6 } from "hono/utils/ipaddr";
import { errorResponse } from "../errors";
import type { AppEnv } from "../lib/types";

type RateLimitOptions = {
  limit: number;
  windowMs: number;
  /** Bounds the memory. When full, the oldest window is dropped. */
  maxWindows?: number;
  now?: () => number;
};

/**
 * Counts per route and IP, in the memory of one Lambda instance: other instances have their own counters, and a
 * new instance starts from zero. It only slows down a single client; the concurrency limit caps the cost.
 */
export function rateLimit({
  limit,
  windowMs,
  maxWindows = 10_000,
  now = Date.now,
}: RateLimitOptions) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return defineMiddleware<AppEnv>(async (c, next) => {
    // Not X-Forwarded-For: the client can send any value in it.
    const ip = c.env.requestContext?.http.sourceIp;
    // Only in local development: a Function URL always sets it.
    if (ip === undefined) return next();

    const key = `${c.req.path} ${toClient(ip)}`;
    const time = now();
    let window = windows.get(key);
    if (window === undefined || window.resetAt <= time) {
      // Delete before set moves the key to the end, so the first key is always the oldest window.
      windows.delete(key);
      const oldest = windows.keys().next();
      if (windows.size >= maxWindows && !oldest.done) windows.delete(oldest.value);
      window = { count: 0, resetAt: time + windowMs };
      windows.set(key, window);
    }

    if (window.count >= limit) {
      c.header("Retry-After", String(Math.ceil((window.resetAt - time) / 1000)));
      return errorResponse(
        c,
        429,
        API_ERROR_CODES.rateLimited,
        "Забагато запитів. Спробуйте пізніше",
      );
    }
    // Counted before the handler runs, so parallel requests cannot all get in.
    window.count++;
    await next();
    // A typo in a form must not lock a person out for a day. Such a request costs no more than a 429.
    if (c.res.status === 400) window.count--;
    return undefined;
  });
}

/** One IPv6 user usually has a whole /64 network, so its addresses count as one client. */
const toClient = (ip: string) =>
  ip.includes(":") && !ip.includes(".") ? expandIPv6(ip).split(":").slice(0, 4).join(":") : ip;
