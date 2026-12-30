import { type ReactNode, useId } from "react";
import { Container } from "../container";
import styles from "./section.module.css";

type SectionProps = {
  title: string;
  lead?: ReactNode;
  /** The anchor for links from the menu. */
  id?: string;
  children?: ReactNode;
};

export function Section({ title, lead, id, children }: SectionProps) {
  const titleId = useId();
  return (
    <section id={id} className={styles["section"]} aria-labelledby={titleId}>
      <Container>
        <div className={styles["header"]}>
          <h2 id={titleId} className={styles["title"]}>
            {title}
          </h2>
          {lead !== undefined && <p className={styles["lead"]}>{lead}</p>}
        </div>
        {children !== undefined && <div className={styles["content"]}>{children}</div>}
      </Container>
    </section>
  );
}
