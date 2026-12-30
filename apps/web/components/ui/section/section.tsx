import { type ReactNode, useId } from "react";
import { Container } from "../container";
import styles from "./section.module.css";

type SectionProps = {
  title: ReactNode;
  lead?: ReactNode;
  /** The anchor for links from the menu. */
  id?: string;
  /** "surface": a light blue background. */
  tone?: "default" | "surface";
  children?: ReactNode;
};

export function Section({ title, lead, id, tone = "default", children }: SectionProps) {
  const titleId = useId();
  const className =
    tone === "surface" ? `${styles["section"]} ${styles["surface"]}` : styles["section"];
  return (
    <section id={id} className={className} aria-labelledby={titleId}>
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
