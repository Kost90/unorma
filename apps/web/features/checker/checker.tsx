"use client";

import { SINGLE_TAX_PROFILES, type SingleTaxProfile } from "@unorma/shared/constants";
import type { KvedEntry, MappingResponse } from "@unorma/shared/schemas";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowIcon } from "@/components/ui/arrow-icon";
import { Button, ButtonLink } from "@/components/ui/button";
import { SECTION_IDS } from "@/constants";
import { HttpError } from "@/lib/fetch-json";
import type { LoadState } from "@/types";
import styles from "./checker.module.css";
import { CodePicker, findSelectionError } from "./code-picker";
import { getMappingResult } from "./lib/get-mapping-result";
import { getTurnstileToken } from "./lib/get-turnstile-token";
import { Report } from "./report";

/** `aside`: stands next to the form. The report takes the place of both. */
export function Checker({ aside }: { aside: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [report, setReport] = useState<LoadState<MappingResponse>>({ status: "idle" });
  const isLoading = report.status === "loading";
  const [isClickNeeded, setIsClickNeeded] = useState(false);
  // Here and not in the report: the choice must survive a return to the form.
  const [profile, setProfile] = useState<SingleTaxProfile>(SINGLE_TAX_PROFILES[1]);
  const [codes, setCodes] = useState<KvedEntry[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  function clearErrors() {
    setError(null);
    setRequestError(null);
  }

  function changeCodes(next: KvedEntry[]) {
    setCodes(next);
    clearErrors();
  }

  function changeQuery(next: string) {
    setQuery(next);
    clearErrors();
  }

  function changeReport(next: LoadState<MappingResponse>) {
    // At once: a screen reader must hear the new label of the section when the focus comes.
    flushSync(() => setReport(next));
    // The pressed button disappears, and the keyboard focus would be lost with it.
    rootRef.current?.focus({ preventScroll: true });
    rootRef.current?.scrollIntoView();
  }

  /** The API writes its messages for the user, in Ukrainian. */
  function getErrorMessage(err: unknown): string {
    const apiMessage = err instanceof HttpError ? err.apiError?.message : undefined;
    return apiMessage ?? "Не вдалося виконати перевірку. Перевірте з’єднання та спробуйте ще раз";
  }

  async function submit() {
    clearErrors();
    const selectionError = findSelectionError(codes, query);
    if (selectionError !== null) {
      // At once: the error moves the input, and the focus must scroll to its final place.
      flushSync(() => setError(selectionError));
      inputRef.current?.focus();
      return;
    }

    const container = turnstileRef.current;
    if (container === null) return;
    setReport({ status: "loading" });
    try {
      const token = await getTurnstileToken(container, setIsClickNeeded);
      const data = await getMappingResult({ kvedCodes: codes.map(({ code }) => code) }, token);
      changeReport({ status: "ready", data });
    } catch (err) {
      setRequestError(getErrorMessage(err));
      setReport({ status: "error" });
    }
  }

  function getLoadingText(): string {
    return isClickNeeded
      ? "Підтвердьте, що ви не робот: поставте позначку над кнопкою."
      : "Звіряємо коди з таблицею відповідності. Це займе кілька секунд.";
  }

  const isReportOpen = report.status === "ready";

  return (
    <section
      ref={rootRef}
      id={SECTION_IDS.check}
      className={styles["checker"]}
      aria-label={isReportOpen ? "Звіт перевірки" : "Перевірка КВЕДів"}
      tabIndex={-1}
    >
      {isReportOpen ? (
        <Report
          mapping={report.data}
          profile={profile}
          onProfileChange={setProfile}
          onBack={() => changeReport({ status: "idle" })}
        />
      ) : (
        <div className={styles["columns"]}>
          <div className={styles["card"]}>
            {/* Only the picker: the button keeps the focus, and Turnstile may ask for a click. */}
            <div inert={isLoading}>
              <CodePicker
                inputRef={inputRef}
                value={codes}
                onChange={changeCodes}
                query={query}
                onQueryChange={changeQuery}
                error={error}
              />
            </div>
            <div ref={turnstileRef} className={isClickNeeded ? styles["turnstile"] : undefined} />
            <div className={styles["actions"]}>
              <Button isLoading={isLoading} onClick={() => void submit()}>
                {isLoading ? (
                  "Перевіряємо…"
                ) : (
                  <>
                    Перевірити безкоштовно <ArrowIcon size={18} />
                  </>
                )}
              </Button>
              <ButtonLink href={`#${SECTION_IDS.howItWorks}`} variant="secondary">
                Як це працює
              </ButtonLink>
            </div>
            <div role="status" className={styles["status"]}>
              {isLoading ? getLoadingText() : null}
            </div>
            {requestError !== null && (
              <p role="alert" className={styles["requestError"]}>
                {requestError}
              </p>
            )}
          </div>
          {aside}
        </div>
      )}
    </section>
  );
}
