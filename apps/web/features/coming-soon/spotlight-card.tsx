"use client";

import { type PointerEvent, type ReactNode, useRef } from "react";
import { Tag } from "@/components/ui/tag";
import styles from "./spotlight-card.module.css";

type SpotlightCardProps = {
  tone: "purple" | "red" | "yellow" | "green";
  icon: ReactNode;
  title: string;
  children: ReactNode;
};

/** A light of the card's color follows the mouse or the pen. */
export function SpotlightCard({ tone, icon, title, children }: SpotlightCardProps) {
  const lightRef = useRef<HTMLSpanElement>(null);

  // Writes to the DOM and not to a state: a state would render the card on every mouse move.
  // Not `:hover`: a tap leaves it on the card, and the light would stay on.
  function moveLight({ pointerType, clientX, clientY, currentTarget }: PointerEvent) {
    if (pointerType === "touch") return;
    const { left, top } = currentTarget.getBoundingClientRect();
    lightRef.current?.style.setProperty("--x", `${clientX - left}px`);
    lightRef.current?.style.setProperty("--y", `${clientY - top}px`);
    currentTarget.toggleAttribute("data-lit", true);
  }

  // A tap must not turn off the light of a mouse that rests on the card.
  function turnOff({ pointerType, currentTarget }: PointerEvent) {
    if (pointerType !== "touch") currentTarget.toggleAttribute("data-lit", false);
  }

  return (
    <div
      className={`${styles["card"]} ${styles[tone]}`}
      onPointerEnter={moveLight}
      onPointerMove={moveLight}
      onPointerLeave={turnOff}
    >
      <span ref={lightRef} className={styles["light"]} aria-hidden="true" />
      <div className={styles["top"]}>
        <span className={styles["icon"]}>{icon}</span>
        <Tag tone="neutral">Скоро</Tag>
      </div>
      <h3 className={styles["title"]}>{title}</h3>
      <p className={styles["text"]}>{children}</p>
    </div>
  );
}
