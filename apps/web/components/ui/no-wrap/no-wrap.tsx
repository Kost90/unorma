import type { ReactNode } from "react";
import styles from "./no-wrap.module.css";

/** For names such as "NACE 2.1-UA". A non-breaking hyphen instead would break copying and search. */
export function NoWrap({ children }: { children: ReactNode }) {
  return <span className={styles["noWrap"]}>{children}</span>;
}
