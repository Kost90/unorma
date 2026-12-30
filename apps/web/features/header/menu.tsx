"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SECTION_IDS } from "@/constants";
import styles from "./menu.module.css";

const NAV_LINKS = [
  { sectionId: SECTION_IDS.howItWorks, label: "Як це працює" },
  { sectionId: SECTION_IDS.report, label: "Що перевіряємо" },
  { sectionId: SECTION_IDS.audience, label: "Для бухгалтерів" },
  { sectionId: SECTION_IDS.faq, label: "Питання" },
];

/** The same breakpoint as in `menu.module.css`. */
const WIDE_LAYOUT = "(width >= 64em)";

/** One list of links: a row on wide screens, a panel under the header with a burger button on the others. */
export function Menu() {
  const navId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  // Off until the burger is pressed: otherwise the closed panel fades out when a rotated tablet leaves the wide layout.
  const [isAnimated, setIsAnimated] = useState(false);

  useEffect(() => {
    const wideLayout = window.matchMedia(WIDE_LAYOUT);

    function reset({ matches }: MediaQueryListEvent) {
      if (!matches) return;
      setIsOpen(false);
      setIsAnimated(false);
    }

    wideLayout.addEventListener("change", reset);
    return () => wideLayout.removeEventListener("change", reset);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    function closeFromOutside({ target }: Event) {
      if (target instanceof Node && !rootRef.current?.contains(target)) setIsOpen(false);
    }

    function closeOnEscape({ key }: KeyboardEvent) {
      if (key !== "Escape") return;
      setIsOpen(false);
      burgerRef.current?.focus();
    }

    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("focusin", closeFromOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("focusin", closeFromOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className={styles["menu"]}>
      <button
        ref={burgerRef}
        type="button"
        className={styles["burger"]}
        aria-label={isOpen ? "Закрити меню" : "Відкрити меню"}
        aria-expanded={isOpen}
        aria-controls={navId}
        onClick={() => {
          setIsAnimated(true);
          setIsOpen(!isOpen);
        }}
      >
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </svg>
      </button>
      <nav
        id={navId}
        className={styles["nav"]}
        aria-label="Головне меню"
        data-animated={isAnimated}
      >
        {NAV_LINKS.map(({ sectionId, label }) => (
          <a
            key={sectionId}
            href={`#${sectionId}`}
            className={styles["link"]}
            onClick={() => setIsOpen(false)}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  );
}
