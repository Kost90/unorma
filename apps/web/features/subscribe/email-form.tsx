"use client";

import { Email } from "@unorma/shared/schemas";
import { type SubmitEvent, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { focusIfLost } from "@/lib/focus-if-lost";
import { getErrorMessage } from "@/lib/get-error-message";
import styles from "./channel.module.css";
import { subscribeEmail } from "./lib/subscribe-email";

export function EmailForm() {
  const errorId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const isLoading = status === "loading";

  function changeEmail(next: string) {
    setEmail(next);
    setEmailError(null);
    setRequestError(null);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setEmailError(null);
    setRequestError(null);
    const parsedEmail = Email.safeParse(email);
    if (!parsedEmail.success) {
      flushSync(() => setEmailError("Вкажіть email у форматі you@mail.com"));
      inputRef.current?.focus();
      return;
    }
    setStatus("loading");
    try {
      await subscribeEmail(parsedEmail.data);
      flushSync(() => setStatus("sent"));
      focusIfLost(resultRef.current);
    } catch (err) {
      setRequestError(
        getErrorMessage(err, "Не вдалося підписатися. Перевірте з’єднання та спробуйте ще раз"),
      );
      setStatus("idle");
    }
  }

  function editEmail() {
    flushSync(() => setStatus("idle"));
    inputRef.current?.focus();
  }

  return (
    <div className={styles["channel"]}>
      {status !== "sent" && (
        // `noValidate`: the shared schema is stricter than the check of the browser.
        <form className={styles["channel"]} noValidate onSubmit={(event) => void submit(event)}>
          <div className={styles["row"]}>
            <input
              ref={inputRef}
              type="email"
              autoComplete="email"
              placeholder="you@mail.com"
              aria-label="Ваш email"
              required
              readOnly={isLoading}
              aria-invalid={emailError !== null}
              aria-describedby={emailError === null ? undefined : errorId}
              className={styles["input"]}
              value={email}
              onChange={(event) => changeEmail(event.target.value)}
            />
            <Button type="submit" variant="outline" isLoading={isLoading}>
              {isLoading ? "Підписуємо…" : "Підписатися"}
            </Button>
          </div>
          {emailError !== null && (
            <p id={errorId} role="alert" className={styles["error"]}>
              {emailError}
            </p>
          )}
        </form>
      )}
      {/* Always in the page: it also announces the result to a person who has moved on to another field. */}
      <div role="status" className={styles["live"]}>
        {isLoading && <p className={styles["note"]}>Надсилаємо лист. Це займе кілька секунд.</p>}
        {status === "sent" && (
          <div ref={resultRef} className={styles["result"]} tabIndex={-1}>
            <h3 className={styles["resultTitle"]}>Перевірте пошту</h3>
            {/* Also fits an address that is subscribed already: the form must not reveal that. */}
            <p>
              Ми надіслали лист на <strong>{email.trim()}</strong>. Відкрийте його — там написано,
              що робити далі.
            </p>
            <Button variant="secondary" onClick={editEmail}>
              Змінити email
            </Button>
          </div>
        )}
      </div>
      {requestError !== null && (
        <p role="alert" className={styles["error"]}>
          {requestError}
        </p>
      )}
      {status !== "sent" && (
        <p className={styles["note"]}>
          Натискаючи «Підписатися», ви погоджуєтеся на обробку email для надсилання сповіщень.
        </p>
      )}
    </div>
  );
}
