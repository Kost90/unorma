import { ArrowIcon } from "@/components/ui/icon";
import styles from "./developer-badge.module.css";

const DEVELOPER_URL = "https://dontsov-dev.com/ua";

export function DeveloperBadge() {
  return (
    // Not `noreferrer`: the developer's site should see that the visitor came from here.
    <a href={DEVELOPER_URL} target="_blank" rel="noopener" className={styles["badge"]}>
      <span className={styles["mark"]} aria-hidden="true">
        KD
      </span>
      <span className={styles["text"]}>
        <span className={styles["role"]}>Розробка всього функціоналу</span>{" "}
        <span className={styles["name"]}>Kostiantyn Dontsov</span>{" "}
        <span className={styles["action"]}>
          Обговорити співпрацю
          <span className={styles["arrow"]}>
            <ArrowIcon size={16} />
          </span>
        </span>
      </span>
    </a>
  );
}
