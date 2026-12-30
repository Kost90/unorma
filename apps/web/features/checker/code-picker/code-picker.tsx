import { MAX_CODES_PER_REQUEST } from "@unorma/shared/constants";
import type { KvedEntry } from "@unorma/shared/schemas";
import { type RefObject, useState } from "react";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import styles from "./code-picker.module.css";
import { useKvedCodes } from "./hooks/use-kved-codes";
import { findMissingCodes, findUnselectedCodes, searchKvedCodes } from "./lib/search-kved-codes";
import { SelectedCodes } from "./selected-codes";

type CodePickerProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  value: readonly KvedEntry[];
  onChange: (value: KvedEntry[]) => void;
  query: string;
  onQueryChange: (query: string) => void;
  error: string | null;
};

export function CodePicker({
  inputRef,
  value,
  onChange,
  query,
  onQueryChange,
  error,
}: CodePickerProps) {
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
    const next = [...value, entry];
    changeCodes(next, `Додано ${code}`);
    // The rest of a pasted list stays: to be picked next, corrected if there is a typo, or shown as left out at the
    // limit.
    onQueryChange(findUnselectedCodes(next, query).join(", "));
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
        error={error}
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
        onQueryChange={onQueryChange}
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
    if (isFull) return `Не увійшли до перевірки: ${query}`;
    if (state.status === "loading") return "Завантажуємо список кодів…";
    if (missing.length > 0) return `Не знайдено: ${missing.join(", ")}`;
    if (state.status !== "ready" || available.length > 0) return null;
    if (found.length === 0) return "Нічого не знайдено";
    return found.length === 1 ? "Цей код уже вибрано" : "Усі знайдені коди вже вибрано";
  }
}
