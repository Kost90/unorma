import { useId } from "react";
import { ActionPlan } from "@/components/ui/action-plan";
import { NoWrap } from "@/components/ui/no-wrap";
import { Section } from "@/components/ui/section";
import { StatusBadge } from "@/components/ui/status-badge";
import { SECTION_IDS } from "@/constants";
import { EXAMPLE_PLAN, EXAMPLE_SUMMARY } from "./constants";
import { ExampleTable } from "./example-table";
import styles from "./report-example.module.css";

export function ReportExample() {
  const titleId = useId();
  return (
    <Section
      id={SECTION_IDS.report}
      tone="surface"
      title={
        <>
          Що буде у звіті про перехід на <NoWrap>NACE 2.1-UA</NoWrap>
        </>
      }
      lead={
        <>
          Для кожного КВЕДу — відповідний код <NoWrap>NACE 2.1-UA</NoWrap> і зрозумілий статус:
          простий перехід, потрібен вибір нового коду або ризик для єдиного податку. Під таблицею —
          покроковий план дій.
        </>
      }
    >
      <div className={styles["card"]}>
        <div className={styles["header"]}>
          <div>
            <h3 id={titleId} className={styles["title"]}>
              Приклад звіту
            </h3>
            <p className={styles["note"]}>
              ФОП, 2 група єдиного податку. Коди та статуси — як у справжній перевірці.
            </p>
          </div>
          <ul className={styles["summary"]} aria-label="Підсумок">
            {EXAMPLE_SUMMARY.map(({ tone, label }) => (
              <li key={tone}>
                <StatusBadge tone={tone}>{label}</StatusBadge>
              </li>
            ))}
          </ul>
        </div>
        <ExampleTable labelledBy={titleId} />
        <ActionPlan stages={EXAMPLE_PLAN} />
      </div>
    </Section>
  );
}
