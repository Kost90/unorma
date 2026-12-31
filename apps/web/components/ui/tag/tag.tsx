import type { ReactNode } from "react";
import styles from "./tag.module.css";

type TagProps = {
  tone: "warning" | "neutral";
  children: ReactNode;
};

export function Tag({ tone, children }: TagProps) {
  return <span className={`${styles["tag"]} ${styles[tone]}`}>{children}</span>;
}
