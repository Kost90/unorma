import type { KvedEntry } from "@unorma/shared/schemas";
import { Button } from "@/components/ui/button";
import styles from "./selected-codes.module.css";

type SelectedCodesProps = {
  codes: readonly KvedEntry[];
  onRemove: (code: string) => void;
};

export function SelectedCodes({ codes, onRemove }: SelectedCodesProps) {
  return (
    <ul className={styles["list"]} aria-label="Вибрані коди">
      {codes.map(({ code, title }) => (
        <li key={code} className={styles["item"]}>
          <span>
            <strong>{code}</strong> {title}
          </span>
          <Button variant="icon" aria-label={`Видалити ${code}`} onClick={() => onRemove(code)}>
            ×
          </Button>
        </li>
      ))}
    </ul>
  );
}
