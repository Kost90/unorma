import * as z from "zod/mini";
import { Email } from "./primitives";

// TODO(owner): review the subscription contract (draft).

export const EmailSubscriptionRequest = z.object({ email: Email });

export type EmailSubscriptionRequest = z.infer<typeof EmailSubscriptionRequest>;

const Chat = z.object({ id: z.int(), type: z.string() });

/** Only the fields we use: zod drops the rest, so names and usernames go no further. */
export const TelegramUpdate = z.object({
  message: z.optional(z.object({ chat: Chat, text: z.optional(z.string()) })),
  my_chat_member: z.optional(
    z.object({ chat: Chat, new_chat_member: z.object({ status: z.string() }) }),
  ),
});
export type TelegramUpdate = z.infer<typeof TelegramUpdate>;

export const SubscriptionResponse = z.object({
  id: z.string(),
});
export type SubscriptionResponse = z.infer<typeof SubscriptionResponse>;
