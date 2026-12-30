import { SECTION_IDS, SITE_NAME } from "@/constants";
import styles from "./logo.module.css";

/** `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png` show the same mark: change them together. */
export function Logo() {
  return (
    <a
      href={`#${SECTION_IDS.top}`}
      className={styles["logo"]}
      aria-label={`${SITE_NAME} — на головну`}
    >
      <span className={styles["mark"]}>U</span>
      <span className={styles["name"]}>{SITE_NAME.toLowerCase()}</span>
    </a>
  );
}
