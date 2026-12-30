import type { ReactNode } from "react";
import styles from "./feature-card.module.css";

type FeatureCardProps = {
  icon: ReactNode;
  tone: "purple" | "red" | "yellow";
  eyebrow?: string;
  title: string;
  children: ReactNode;
};

export function FeatureCard({ icon, tone, eyebrow, title, children }: FeatureCardProps) {
  return (
    <div className={`${styles["card"]} ${styles[tone]}`}>
      <span className={styles["icon"]}>{icon}</span>
      <div className={styles["heading"]}>
        {eyebrow !== undefined && <p className={styles["eyebrow"]}>{eyebrow}</p>}
        <h3 className={styles["title"]}>{title}</h3>
      </div>
      <p className={styles["text"]}>{children}</p>
    </div>
  );
}
