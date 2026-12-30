"use client";

import type { KvedEntry } from "@unorma/shared/schemas";
import { type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowIcon } from "@/components/ui/arrow-icon";
import { Button, ButtonLink } from "@/components/ui/button";
import { SECTION_IDS } from "@/constants";
import type { LoadState } from "@/types";
import styles from "./checker.module.css";
import { CodePicker, findSelectionError } from "./code-picker";
import { Report } from "./report";

/** `aside`: stands next to the form. The report takes the place of both. */
export function Checker({ aside }: { aside: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [codes, setCodes] = useState<KvedEntry[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<LoadState<readonly KvedEntry[]>>({ status: "idle" });

  function changeCodes(next: KvedEntry[]) {
    setCodes(next);
    setError(null);
  }

  function changeQuery(next: string) {
    setQuery(next);
    setError(null);
  }

  function changeReport(next: LoadState<readonly KvedEntry[]>) {
    // At once: a screen reader must hear the new label of the section when the focus comes.
    flushSync(() => setReport(next));
    // The pressed button disappears, and the keyboard focus would be lost with it.
    rootRef.current?.focus({ preventScroll: true });
    rootRef.current?.scrollIntoView();
  }

  function submit() {
    const selectionError = findSelectionError(codes, query);
    if (selectionError !== null) {
      // At once: the error moves the input, and the focus must scroll to its final place.
      flushSync(() => setError(selectionError));
      inputRef.current?.focus();
      return;
    }
    // TODO: send the codes to POST /mapping, show "loading" and "error", and give the answer to the report.
    changeReport({ status: "ready", data: codes });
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
        <Report codes={report.data} onBack={() => changeReport({ status: "idle" })} />
      ) : (
        <div className={styles["columns"]}>
          <div className={styles["card"]}>
            <CodePicker
              inputRef={inputRef}
              value={codes}
              onChange={changeCodes}
              query={query}
              onQueryChange={changeQuery}
              error={error}
            />
            <div className={styles["actions"]}>
              <Button onClick={submit}>
                Перевірити безкоштовно
                <ArrowIcon size={18} />
              </Button>
              <ButtonLink href={`#${SECTION_IDS.howItWorks}`} variant="secondary">
                Як це працює
              </ButtonLink>
            </div>
          </div>
          {aside}
        </div>
      )}
    </section>
  );
}
