import { DocumentCheckIcon, Icon } from "@/components/ui/icon";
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
            <DocumentCheckIcon size={22} />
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
          <Icon size={16}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </Icon>
        </span>
        Звіт за 2 хвилини
      </p>
    </figure>
  );
}
