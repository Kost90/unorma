"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button, ButtonLink } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { focusIfLost } from "@/lib/focus-if-lost";
import { getErrorMessage } from "@/lib/get-error-message";
import type { LoadState } from "@/types";
import styles from "./channel.module.css";
import { requestBotLink } from "./lib/request-bot-link";

export function TelegramSubscribe() {
  const resultRef = useRef<HTMLDivElement>(null);
  const [botLink, setBotLink] = useState<LoadState<string>>({ status: "idle" });
  const [requestError, setRequestError] = useState<string | null>(null);
  const isLoading = botLink.status === "loading";

  async function subscribe() {
    setRequestError(null);
    setBotLink({ status: "loading" });
    try {
      const data = await requestBotLink();
      flushSync(() => setBotLink({ status: "ready", data }));
      focusIfLost(resultRef.current);
    } catch (err) {
      setRequestError(
        getErrorMessage(
          err,
          "Не вдалося створити посилання на бота. Перевірте з’єднання та спробуйте ще раз",
        ),
      );
      setBotLink({ status: "error" });
    }
  }

  return (
    <div className={styles["channel"]}>
      {botLink.status !== "ready" && (
        <Button isLoading={isLoading} onClick={() => void subscribe()}>
          <TelegramIcon />
          {isLoading ? "Готуємо посилання…" : "Підписатися в Telegram"}
        </Button>
      )}
      {/* Always in the page: it also announces the result to a person who has moved on to another field. */}
      <div role="status" className={styles["live"]}>
        {isLoading && (
          <p className={styles["note"]}>Готуємо посилання на бота. Це займе кілька секунд.</p>
        )}
        {botLink.status === "ready" && (
          <div ref={resultRef} className={styles["result"]} tabIndex={-1}>
            <h3 className={styles["resultTitle"]}>Залишився один крок</h3>
            <p>Відкрийте бота й натисніть «Start» — без цього він не зможе вам написати.</p>
            {/* A link and not `window.open`: browsers block a tab that opens after a request. */}
            <ButtonLink href={botLink.data} target="_blank" rel="noreferrer">
              <TelegramIcon />
              Відкрити бота в Telegram
            </ButtonLink>
          </div>
        )}
      </div>
      {requestError !== null && (
        <p role="alert" className={styles["error"]}>
          {requestError}
        </p>
      )}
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
