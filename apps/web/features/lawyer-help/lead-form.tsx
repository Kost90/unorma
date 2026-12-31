"use client";

import { MAX_LEAD_NAME_LENGTH } from "@unorma/shared/constants";
import { type SubmitEvent, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { focusIfLost } from "@/lib/focus-if-lost";
import { getErrorMessage } from "@/lib/get-error-message";
import styles from "./lead-form.module.css";
import { parseContact } from "./lib/parse-contact";
import { submitLead } from "./lib/submit-lead";

const MAX_CONTACT_LENGTH = 254;
const CONTACT_HINT = "Вкажіть номер телефону або email";

export function LeadForm() {
  const id = useId();
  const nameId = `${id}-name`;
  const contactId = `${id}-contact`;
  const contactErrorId = `${id}-contact-error`;
  const contactRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [contactError, setContactError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "sent">("idle");
  const isLoading = status === "loading";

  function changeName(next: string) {
    setName(next);
    setRequestError(null);
  }

  function changeContact(next: string) {
    setContact(next);
    setContactError(null);
    setRequestError(null);
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setContactError(null);
    setRequestError(null);
    try {
      const parsedContact = parseContact(contact);
      if (parsedContact === null) {
        flushSync(() => setContactError(CONTACT_HINT));
        contactRef.current?.focus();
        return;
      }
      // After Enter the focus is in a field, and `inert` on the fields would drop it.
      buttonRef.current?.focus();
      setStatus("loading");
      // The browser does not submit the form without the consent: its checkbox is required.
      await submitLead({ name: name.trim(), ...parsedContact, consent: true });
      flushSync(() => setStatus("sent"));
      focusIfLost(successRef.current);
    } catch (err) {
      setRequestError(
        getErrorMessage(
          err,
          "Не вдалося надіслати заявку. Перевірте з’єднання та спробуйте ще раз",
        ),
      );
      setStatus("idle");
    }
  }

  return (
    <div className={styles["form"]}>
      {status !== "sent" && (
        <form className={styles["form"]} onSubmit={(event) => void submit(event)}>
          {/* Only the fields: the button has the focus while the form is being sent. */}
          <div className={styles["fields"]} inert={isLoading}>
            <div className={styles["field"]}>
              <label htmlFor={nameId} className={styles["label"]}>
                Ваше ім’я
              </label>
              <input
                id={nameId}
                type="text"
                autoComplete="name"
                required
                // Rejects a name of spaces only.
                pattern=".*\S.*"
                title="Вкажіть ваше ім’я"
                maxLength={MAX_LEAD_NAME_LENGTH}
                className={styles["input"]}
                value={name}
                onChange={(event) => changeName(event.target.value)}
              />
            </div>
            <div className={styles["field"]}>
              <label htmlFor={contactId} className={styles["label"]}>
                Телефон або email
              </label>
              <input
                ref={contactRef}
                id={contactId}
                type="text"
                inputMode="email"
                autoComplete="email"
                placeholder="+380 або you@mail.com"
                required
                pattern=".*\S.*"
                title={CONTACT_HINT}
                maxLength={MAX_CONTACT_LENGTH}
                aria-invalid={contactError !== null}
                aria-describedby={contactError === null ? undefined : contactErrorId}
                className={styles["input"]}
                value={contact}
                onChange={(event) => changeContact(event.target.value)}
              />
              {contactError !== null && (
                <p id={contactErrorId} role="alert" className={styles["error"]}>
                  {contactError}
                </p>
              )}
            </div>
            <label className={styles["consent"]}>
              <input type="checkbox" required />
              Погоджуюся на обробку персональних даних
            </label>
          </div>
          <Button ref={buttonRef} type="submit" variant="inverse" isLoading={isLoading}>
            {isLoading ? "Надсилаємо…" : "Залишити заявку"}
          </Button>
        </form>
      )}
      {/* Always in the page: it also announces the result to a person who has moved on to another section. */}
      <div role="status" className={styles["live"]}>
        {isLoading && <p className={styles["note"]}>Надсилаємо заявку. Це займе кілька секунд.</p>}
        {status === "sent" && (
          <div ref={successRef} className={styles["success"]} tabIndex={-1}>
            <h3 className={styles["successTitle"]}>Дякуємо! Заявку надіслано</h3>
            <p>Юрист зв’яжеться з вами за вказаним контактом.</p>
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
