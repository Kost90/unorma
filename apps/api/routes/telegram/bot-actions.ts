import type { TelegramUpdate } from "@unorma/shared";

type BotAction = { type: "subscribe" | "unsubscribe"; chatId: number } | { type: "ignore" };

export function toBotAction({ message, my_chat_member }: TelegramUpdate): BotAction {
  if (message?.chat.type === "private") {
    const chatId = message.chat.id;
    const command = message.text?.split(/\s/)[0];

    if (command === "/start") return { type: "subscribe", chatId };
    if (command === "/stop") return { type: "unsubscribe", chatId };
  }

  if (
    my_chat_member?.chat.type === "private" &&
    my_chat_member.new_chat_member.status === "kicked"
  ) {
    return { type: "unsubscribe", chatId: my_chat_member.chat.id };
  }

  return {
    type: "ignore",
  };
}
