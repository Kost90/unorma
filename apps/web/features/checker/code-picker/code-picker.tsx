import { MAX_CODES_PER_REQUEST } from "@unorma/shared/constants";
import type { KvedEntry } from "@unorma/shared/schemas";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import styles from "./code-picker.module.css";
import { useKvedCodes } from "./hooks/use-kved-codes";
import { findFullCodes, findMissingCodes, searchKvedCodes } from "./lib/search-kved-codes";
import { SelectedCodes } from "./selected-codes";

type CodePickerProps = {
  value: readonly KvedEntry[];
  onChange: (value: KvedEntry[]) => void;
};

export function CodePicker({ value, onChange }: CodePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const { state, load } = useKvedCodes();

  const isFull = value.length >= MAX_CODES_PER_REQUEST;
  const found = state.status === "ready" ? searchKvedCodes(state.data, query) : [];
  const missing = state.status === "ready" ? findMissingCodes(state.data, query) : [];
  const available = found.filter(({ code }) => !value.some((entry) => entry.code === code));

  function changeCodes(next: KvedEntry[], message: string) {
    onChange(next);
    setAnnouncement(`${message}. Вибрано кодів: ${next.length} із ${MAX_CODES_PER_REQUEST}`);
  }

  function retry() {
    void load();
    // The button disappears. The focus also opens the list for a query that is already typed.
    inputRef.current?.focus();
  }

  function select(code: string) {
    const entry = available.find((item) => item.code === code);
    if (entry === undefined) return;
    changeCodes([...value, entry], `Додано ${code}`);
    if (value.length + 1 >= MAX_CODES_PER_REQUEST) {
      setQuery("");
      return;
    }
    // After a pasted list of codes the rest of it stays, to be picked next. In the end only the codes that do not
    // exist are left, so that a typo can be corrected.
    const hasMoreCodes = findFullCodes(query).length > 0 && available.length > 1;
    if (!hasMoreCodes) setQuery(missing.join(", "));
  }

  function remove(code: string) {
    changeCodes(
      value.filter((entry) => entry.code !== code),
      `Видалено ${code}`,
    );
    // The pressed button disappears, and the keyboard focus would be lost with it.
    inputRef.current?.focus();
  }

  return (
    <div>
      <Combobox
        inputRef={inputRef}
        label="Ваші коди КВЕД-2010"
        listLabel="Коди КВЕД-2010"
        placeholder="Код або назва діяльності"
        hint={
          isFull
            ? `Вибрано максимум кодів: ${MAX_CODES_PER_REQUEST}. Щоб додати інший, видаліть один із вибраних.`
            : `Можна вибрати до ${MAX_CODES_PER_REQUEST} кодів.`
        }
        query={query}
        options={available.map(({ code, title }) => ({
          id: code,
          content: (
            <>
              <strong>{code}</strong> {title}
            </>
          ),
        }))}
        isReadOnly={isFull}
        onQueryChange={setQuery}
        onSelect={select}
        onFocus={() => void load()}
      />
      <div role="status">{getStatusText()}</div>
      <div role="status" className={styles["visuallyHidden"]}>
        {announcement}
      </div>
      {state.status === "error" && (
        <div role="alert" className={styles["error"]}>
          Не вдалося завантажити список кодів.
          <Button variant="secondary" onClick={retry}>
            Спробувати ще раз
          </Button>
        </div>
      )}
      {value.length > 0 && <SelectedCodes codes={value} onRemove={remove} />}
    </div>
  );

  function getStatusText(): string | null {
    if (query.trim() === "") return null;
    if (state.status === "loading") return "Завантажуємо список кодів…";
    if (missing.length > 0) return `Не знайдено: ${missing.join(", ")}`;
    if (state.status !== "ready" || available.length > 0) return null;
    if (found.length === 0) return "Нічого не знайдено";
    return found.length === 1 ? "Цей код уже вибрано" : "Усі знайдені коди вже вибрано";
  }
}
