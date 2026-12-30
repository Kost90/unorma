import type { KvedEntry } from "@unorma/shared/schemas";
import { Button } from "@/components/ui/button";
import styles from "./report.module.css";

type ReportProps = {
  codes: readonly KvedEntry[];
  onBack: () => void;
};

// TODO: a placeholder. Show the answer of POST /mapping. When the report grows, load it with `import()` together with
// the request, so that its code stays out of the first load.
export function Report({ codes, onBack }: ReportProps) {
  return (
    <div className={styles["report"]}>
      <h2 className={styles["title"]}>Звіт перевірки</h2>
      <p className={styles["note"]}>Звіт ще в розробці. Ви вибрали такі коди:</p>
      <ul className={styles["codes"]}>
        {codes.map(({ code, title }) => (
          <li key={code}>
            <strong>{code}</strong> {title}
          </li>
        ))}
      </ul>
      <Button variant="secondary" onClick={onBack}>
        Змінити коди
      </Button>
    </div>
  );
}
