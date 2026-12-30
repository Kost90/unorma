import { StatusBadge } from "@/components/ui/status-badge";
import styles from "./report-preview.module.css";

/** Must agree with the classifier and the single-tax rules: visitors can check the same codes. */
const ROWS = [
  { subject: "85.59 → 85.59", status: "ok", label: "Номер коду не зміниться" },
  { subject: "96.02 → 2 варіанти", status: "warning", label: "Потрібен ваш вибір" },
  { subject: "Єдиний податок, 2 група", status: "ok", label: "Обмежень не знайдено" },
] as const;

export function ReportPreview() {
  return (
    <figure className={styles["preview"]} aria-label="Приклад звіту">
      <span className={styles["accentDot"]} aria-hidden="true" />
      <span className={styles["okDot"]} aria-hidden="true" />
      <div className={styles["card"]}>
        <div className={styles["header"]}>
          <span className={styles["headerIcon"]}>
            <svg
              aria-hidden="true"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="m9 14 2 2 4-4" />
            </svg>
          </span>
          <div>
            <p className={styles["title"]}>Звіт перевірки</p>
            <p className={styles["note"]}>ФОП · 2 КВЕДи · єдиний податок</p>
          </div>
        </div>
        {ROWS.map(({ subject, status, label }) => (
          <p key={subject} className={styles["row"]}>
            {subject} <StatusBadge tone={status}>{label}</StatusBadge>
          </p>
        ))}
        <p className={styles["note"]}>План дій: 3 етапи</p>
      </div>
      <p className={styles["badge"]}>
        <span className={styles["badgeIcon"]}>
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </span>
        Звіт за 2 хвилини
      </p>
    </figure>
  );
}
