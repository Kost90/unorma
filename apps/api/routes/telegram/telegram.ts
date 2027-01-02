import { API_ROUTES, TelegramUpdate } from "@unorma/shared";
import { Hono } from "hono/tiny";
import type { Config } from "../../config/load-config";
import { log } from "../../lib/log";
import type { GetRepository } from "../../lib/repository";
import type { AppEnv } from "../../lib/types";
import { telegramSecret } from "../../middleware/telegram-secret";
import { toBotAction } from "./bot-actions";

const SUBSCRIBED_TEXT =
  "Вітаємо! Ви підписалися на сповіщення Unorma.\n\n" +
  "Напишемо вам, щойно затвердять офіційний порядок переходу на коди NACE 2.1-UA.\n\n" +
  "Щоб відписатися, надішліть /stop";
const UNSUBSCRIBED_TEXT =
  "Ви відписалися, більше не надсилатимемо сповіщень.\n\nЩоб підписатися знову, надішліть /start";

/** Telegram runs the method from the answer to a webhook, so the API does not need the token of the bot. */
const sendMessage = (chatId: number, text: string) => ({
  method: "sendMessage",
  chat_id: chatId,
  text,
});

/**
 * Telegram repeats an update until it gets a 2xx, so only an error that a repeat can fix, such as a database
 * outage, may end in a 500.
 */
export const telegram = (config: Config, getRepository: GetRepository) =>
  new Hono<AppEnv>().post(
    API_ROUTES.telegram,
    telegramSecret(config.telegramWebhookSecret),
    async (c) => {
      const update = TelegramUpdate.safeParse(await c.req.json().catch(() => null));
      if (!update.success) {
        // Without the issues and the body: they may hold personal data.
        log("error", { requestId: c.get("requestId"), error: "Telegram: unexpected update" });
        return c.body(null, 200);
      }

      const action = toBotAction(update.data);
      switch (action.type) {
        case "subscribe": {
          const repository = await getRepository();
          await repository.activateTelegramSubscription(action.chatId);
          return c.json(sendMessage(action.chatId, SUBSCRIBED_TEXT));
        }
        case "unsubscribe": {
          const repository = await getRepository();
          await repository.deactivateTelegramSubscription(action.chatId);
          // Also after a block, when it cannot arrive: Telegram just drops it.
          return c.json(sendMessage(action.chatId, UNSUBSCRIBED_TEXT));
        }
        case "ignore":
          return c.body(null, 200);
      }
    },
  );
