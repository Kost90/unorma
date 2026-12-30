import type { SingleTaxProfile } from "@unorma/shared/constants";
import type { MappingResponse } from "@unorma/shared/schemas";
import { ActionPlan } from "@/components/ui/action-plan";
import { Button } from "@/components/ui/button";
import { buildActionPlan } from "../lib/build-action-plan";
import { ProfilePicker } from "./profile-picker";
import styles from "./report.module.css";
import { ReportItem } from "./report-item";

type ReportProps = {
  mapping: MappingResponse;
  profile: SingleTaxProfile;
  onProfileChange: (profile: SingleTaxProfile) => void;
  onBack: () => void;
};

// TODO: when the report grows, load it with `import()` together with the request, so that its code stays out of the
// first load.
export function Report({ mapping, profile, onProfileChange, onBack }: ReportProps) {
  const { items, rules, rulesDate } = mapping;

  return (
    <div className={styles["report"]}>
      <div>
        <h2 className={styles["title"]}>Звіт перевірки</h2>
        <p className={styles["note"]}>
          Правила єдиного податку станом на {rulesDate.split("-").reverse().join(".")}
        </p>
      </div>
      <ProfilePicker value={profile} onChange={onProfileChange} />
      <ul className={styles["items"]}>
        {items.map((item) => (
          <ReportItem key={item.kvedCode} item={item} rules={rules} profile={profile} />
        ))}
      </ul>
      <ActionPlan stages={buildActionPlan(items, profile)} />
      <p className={styles["note"]}>
        Результати перевірки мають інформаційний характер і не є юридичною консультацією.
      </p>
      <div>
        <Button variant="secondary" onClick={onBack}>
          Змінити коди
        </Button>
      </div>
    </div>
  );
}
