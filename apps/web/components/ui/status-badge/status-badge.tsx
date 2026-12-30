import type { ReactNode } from "react";
import styles from "./status-badge.module.css";

type StatusBadgeProps = {
  tone: "ok" | "warning" | "danger";
  children: ReactNode;
};

export function StatusBadge({ tone, children }: StatusBadgeProps) {
  return <span className={`${styles["badge"]} ${styles[tone]}`}>{children}</span>;
}
