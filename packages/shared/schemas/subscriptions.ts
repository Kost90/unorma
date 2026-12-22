import * as z from "zod/mini";
import { Email } from "./primitives";

// TODO(owner): review the subscription contract (draft).

export const SubscriptionRequest = z.discriminatedUnion("channel", [
  z.object({ channel: z.literal("email"), email: Email }),
  /** Telegram subscriptions finish in the bot: the response carries a deep link to it. */
  z.object({ channel: z.literal("telegram") }),
]);
export type SubscriptionRequest = z.infer<typeof SubscriptionRequest>;
export type SubscriptionChannel = SubscriptionRequest["channel"];

export const SubscriptionResponse = z.object({
  id: z.string(),
  /** Deep link to the Telegram bot, for the "telegram" channel. */
  telegramLink: z.optional(z.url()),
});
export type SubscriptionResponse = z.infer<typeof SubscriptionResponse>;
