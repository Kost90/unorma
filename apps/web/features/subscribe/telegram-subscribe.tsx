import { ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import styles from "./channel.module.css";

export function TelegramSubscribe() {
  return (
    <div className={styles["channel"]}>
      <ButtonLink href="https://t.me/dev_bot_legal_bot?start=site" target="_blank" rel="noreferrer">
        <TelegramIcon />
        Підписатися в Telegram
      </ButtonLink>
      <p className={styles["note"]}>
        У Telegram натисніть «Start» — без цього бот не зможе вам написати.
      </p>
    </div>
  );
}

function TelegramIcon() {
  return (
    <Icon size={20} strokeWidth={2}>
      <path d="M21 3 3 10.5l7 2.5 2.5 7z" />
      <path d="m21 3-11 10" />
    </Icon>
  );
}
