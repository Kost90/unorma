import { type ReactNode, useId } from "react";
import { Container } from "../container";
import styles from "./section.module.css";

type SectionProps = {
  title: string;
  /** The anchor for links from the menu. */
  id?: string;
  children?: ReactNode;
};

export function Section({ title, id, children }: SectionProps) {
  const titleId = useId();
  return (
    <section id={id} className={styles["section"]} aria-labelledby={titleId}>
      <Container>
        <h2 id={titleId} className={styles["title"]}>
          {title}
        </h2>
        {children}
      </Container>
    </section>
  );
}
