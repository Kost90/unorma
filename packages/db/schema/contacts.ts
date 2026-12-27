// Personal data: never log these rows and never copy them to a dev branch.
import { SUBSCRIPTION_CHANNELS, SUBSCRIPTION_STATUSES } from "@unorma/shared/constants";
import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { oneOf } from "./checks";

/** Requests for help from a lawyer. */
export const leads = pgTable(
  "leads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    message: text("message"),
    /** When the person agreed to the processing of personal data. */
    consentedAt: timestamp("consented_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("leads_has_contact", sql`${t.phone} is not null or ${t.email} is not null`)],
);

export const subscriptions = pgTable(
  "subscriptions",
  {
    /** Also the start parameter in the deep link to the Telegram bot. */
    id: uuid("id").primaryKey().defaultRandom(),
    channel: text("channel", { enum: SUBSCRIPTION_CHANNELS }).notNull(),
    email: text("email"),
    /** Known only after the person opens the bot. */
    telegramChatId: bigint("telegram_chat_id", { mode: "number" }).unique(
      "subscriptions_telegram_chat_id_key",
    ),
    status: text("status", { enum: SUBSCRIPTION_STATUSES }).notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("subscriptions_email_key").on(sql`lower(${t.email})`),
    check("subscriptions_channel_valid", oneOf(t.channel, SUBSCRIPTION_CHANNELS)),
    check("subscriptions_status_valid", oneOf(t.status, SUBSCRIPTION_STATUSES)),
    check(
      "subscriptions_address_by_channel",
      sql`case ${t.channel}
        when 'email' then ${t.email} is not null and ${t.telegramChatId} is null
        when 'telegram' then ${t.email} is null
          and (${t.status} <> 'active' or ${t.telegramChatId} is not null)
      end`,
    ),
  ],
);
