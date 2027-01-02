import { SingleTaxRule } from "@unorma/shared/schemas";
import { and, asc, eq, gte, inArray, isNull, lte, notLike, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { alias } from "drizzle-orm/pg-core";
import pg from "pg";
import * as z from "zod/mini";
import type { Tx } from "./client";
import * as schema from "./schema";
import {
  kvedCodes,
  kvedNaceLinks,
  legalRuleNaceCodes,
  legalRules,
  naceCodes,
  subscriptions,
} from "./schema";

/** Turnstile (3 s), connecting and two queries together must stay below the 10 s timeout of the Lambda. */
const TIMEOUT_MS = 2000;

export type Repository = ReturnType<typeof createRepository>;
export type KvedLinkRow = Awaited<ReturnType<Repository["findKvedLinks"]>>[number];

export function createRepository(databaseUrl: string) {
  const pool = new pg.Pool({
    connectionString: databaseUrl,
    // A Lambda instance handles one request at a time.
    max: 1,
    connectionTimeoutMillis: TIMEOUT_MS,
    query_timeout: TIMEOUT_MS,
  });
  // Without a listener a dropped idle connection crashes the process. The pool replaces it by itself.
  pool.on("error", () => {});
  const queries = createQueries(drizzle(pool, { schema }));
  return {
    findKvedLinks: (codes: readonly string[]) => nameTimeout(queries.findKvedLinks(codes)),
    findSingleTaxRules: (day: string) => nameTimeout(queries.findSingleTaxRules(day)),
    hasKvedCodes: () => nameTimeout(queries.hasKvedCodes()),
    activateTelegramSubscription: (chatId: number) =>
      nameTimeout(queries.activateTelegramSubscription(chatId)),
    deactivateTelegramSubscription: (chatId: number) =>
      nameTimeout(queries.deactivateTelegramSubscription(chatId)),
    close: () => pool.end(),
  };
}

/** The API logs the names of errors but not their messages, and `pg` reports a timeout only in the message. */
export class DatabaseTimeoutError extends Error {
  override name = "DatabaseTimeoutError";
}

async function nameTimeout<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (err) {
    throw isTimeout(err) ? new DatabaseTimeoutError("Postgres timed out", { cause: err }) : err;
  }
}

/** Drizzle and the pool wrap the error of `pg` and keep it in `cause`. */
const isTimeout = (err: unknown): boolean =>
  err instanceof Error && (/\btimeout\b/i.test(err.message) || isTimeout(err.cause));

/** Separate from the pool, so the tests can run the queries in a transaction. */
export function createQueries(db: Pick<Tx, "select" | "update" | "insert">) {
  return {
    async findKvedLinks(codes: readonly string[]) {
      const division = alias(naceCodes, "division");
      return db
        .select({
          kvedCode: kvedCodes.code,
          kvedTitle: kvedCodes.title,
          kind: kvedNaceLinks.mappingKind,
          naceCode: naceCodes.code,
          naceTitle: naceCodes.title,
          movedActivities: kvedNaceLinks.movedActivities,
          sectionCode: division.parentCode,
        })
        .from(kvedCodes)
        .leftJoin(kvedNaceLinks, eq(kvedNaceLinks.kvedCode, kvedCodes.code))
        .leftJoin(naceCodes, eq(naceCodes.code, kvedNaceLinks.naceCode))
        .leftJoin(division, eq(division.code, sql`left(${naceCodes.code}, 2)`))
        .where(inArray(kvedCodes.code, [...codes]))
        .orderBy(asc(kvedCodes.code), asc(naceCodes.code));
    },

    async findSingleTaxRules(day: string) {
      const rows = await db
        .select({
          ruleId: legalRules.ruleId,
          entityTypes: legalRules.entityTypes,
          params: legalRules.params,
          title: legalRules.title,
          message: legalRules.message,
          legalTitle: legalRules.legalTitle,
          legalUrl: legalRules.legalUrl,
          // strip_nulls: LegalRuleCode has no null condition, only an absent one.
          codes: sql<unknown>`json_agg(json_strip_nulls(json_build_object(
            'naceCode', ${legalRuleNaceCodes.naceCode},
            'effect', ${legalRuleNaceCodes.effect},
            'condition', ${legalRuleNaceCodes.condition})))`,
        })
        .from(legalRules)
        .innerJoin(legalRuleNaceCodes, eq(legalRuleNaceCodes.legalRuleId, legalRules.id))
        .where(
          and(
            eq(legalRules.topic, "single_tax"),
            // The "dev." rules come from the seed.
            notLike(legalRules.ruleId, "dev.%"),
            isNull(legalRules.supersededAt),
            lte(legalRules.validFrom, day),
            or(isNull(legalRules.validTo), gte(legalRules.validTo, day)),
          ),
        )
        .groupBy(legalRules.id)
        .orderBy(asc(legalRules.ruleId));
      return z.array(SingleTaxRule).parse(rows);
    },

    async hasKvedCodes() {
      const rows = await db.select({ code: kvedCodes.code }).from(kvedCodes).limit(1);
      return rows.length > 0;
    },

    async activateTelegramSubscription(chatId: number) {
      await db
        .insert(subscriptions)
        .values({ channel: "telegram", telegramChatId: chatId, status: "active" })
        .onConflictDoUpdate({
          target: subscriptions.telegramChatId,
          set: { status: "active" },
        });
    },

    async deactivateTelegramSubscription(chatId: number) {
      await db
        .update(subscriptions)
        .set({ status: "unsubscribed" })
        .where(eq(subscriptions.telegramChatId, chatId));
    },
  };
}
