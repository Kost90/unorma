"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useId,
  useRef,
  useState,
} from "react";
import styles from "./combobox.module.css";

export type ComboboxOption = { id: string; content: ReactNode };

type ComboboxProps = {
  inputRef: RefObject<HTMLInputElement | null>;
  label: string;
  /** The name of the list for assistive technology. */
  listLabel: string;
  placeholder: string;
  hint: string;
  error?: string | null;
  query: string;
  /** Already filtered by the query. The list is open only while there are any. */
  options: readonly ComboboxOption[];
  isReadOnly?: boolean;
  onQueryChange: (query: string) => void;
  onSelect: (id: string) => void;
  onFocus?: () => void;
};

/** An input with a list of suggestions, after the ARIA combobox pattern. The parent owns the query and the search. */
export function Combobox({
  inputRef,
  label,
  listLabel,
  placeholder,
  hint,
  error = null,
  query,
  options,
  isReadOnly = false,
  onQueryChange,
  onSelect,
  onFocus,
}: ComboboxProps) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const isListOpen = isOpen && !isReadOnly && options.length > 0;
  const activeOption = isListOpen ? options[activeIndex] : undefined;
  const toElementId = (option: ComboboxOption) => `${id}-option-${option.id}`;

  function select(option: ComboboxOption) {
    onSelect(option.id);
    setActiveIndex(0);
    // The list stays open when the parent keeps the query, and its first option must be visible.
    listRef.current?.scrollTo({ top: 0 });
    inputRef.current?.focus();
  }

  function moveActive(step: 1 | -1) {
    if (!isListOpen) {
      setIsOpen(true);
      return;
    }
    const next = (activeIndex + step + options.length) % options.length;
    setActiveIndex(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  }

  function handleBlur({ relatedTarget }: FocusEvent) {
    const isInside =
      relatedTarget === inputRef.current || listRef.current?.contains(relatedTarget) === true;
    if (!isInside) setIsOpen(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        moveActive(event.key === "ArrowDown" ? 1 : -1);
        break;
      case "Enter":
        if (activeOption === undefined) return;
        event.preventDefault();
        select(activeOption);
        break;
      case "Escape":
        setIsOpen(false);
        break;
    }
  }

  return (
    <div>
      <label htmlFor={`${id}-input`} className={styles["label"]}>
        {label}
      </label>
      {/* Above the input: the open list would cover it below. */}
      {error !== null && (
        <p id={`${id}-error`} role="alert" className={styles["error"]}>
          {error}
        </p>
      )}
      <div className={styles["field"]}>
        <input
          ref={inputRef}
          id={`${id}-input`}
          className={styles["input"]}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isListOpen}
          aria-controls={`${id}-list`}
          aria-activedescendant={activeOption && toElementId(activeOption)}
          aria-describedby={error === null ? `${id}-hint` : `${id}-error ${id}-hint`}
          aria-invalid={error !== null}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          // Not `disabled`: that would drop the keyboard focus when it changes right after a selection.
          readOnly={isReadOnly}
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            onFocus?.();
          }}
          onClick={() => setIsOpen(true)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        <div
          // A new list for each query starts scrolled to the top.
          key={query}
          ref={listRef}
          id={`${id}-list`}
          className={styles["list"]}
          role="listbox"
          aria-label={listLabel}
          hidden={!isListOpen}
          // Browsers put a scrollable element into the tab order, and Tab would stop here.
          tabIndex={-1}
          // Keeps the focus in the input, otherwise its blur closes the list before the click.
          onMouseDown={(event) => event.preventDefault()}
          onBlur={handleBlur}
        >
          {isListOpen &&
            options.map((option) => (
              <div
                key={option.id}
                id={toElementId(option)}
                className={styles["option"]}
                role="option"
                tabIndex={-1}
                aria-selected={option === activeOption}
                onClick={() => select(option)}
                // Assistive technology can move the focus to an option.
                onKeyDown={(event) => {
                  if (event.key === "Enter") select(option);
                }}
              >
                {option.content}
              </div>
            ))}
        </div>
      </div>
      <p id={`${id}-hint`} className={styles["hint"]}>
        {hint}
      </p>
    </div>
  );
}
