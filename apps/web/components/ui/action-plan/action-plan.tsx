import styles from "./action-plan.module.css";

type Stage = { stage: number; title: string; steps: readonly string[] };

export function ActionPlan({ stages }: { stages: readonly Stage[] }) {
  return (
    <div>
      <h3 className={styles["title"]}>План переходу на нові КВЕДи</h3>
      <ol className={styles["stages"]}>
        {stages.map(({ stage, title, steps }) => (
          <li key={stage} className={styles["stage"]}>
            <h4 className={styles["heading"]}>
              <span className={styles["number"]} aria-hidden="true">
                {stage}
              </span>
              {title}
            </h4>
            <ul className={styles["steps"]}>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
