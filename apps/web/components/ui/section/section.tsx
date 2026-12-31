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
  /** No space above: for a section that follows another one with the same background. */
  isContinued?: boolean;
  /** "split": on wide screens the title stands to the left of the content. */
  layout?: "stacked" | "split";
  children?: ReactNode;
};

export function Section({
  title,
  lead,
  id,
  tone = "default",
  isContinued = false,
  layout = "stacked",
  children,
}: SectionProps) {
  const titleId = useId();
  const classNames = [styles["section"]];
  if (tone === "surface") classNames.push(styles["surface"]);
  if (isContinued) classNames.push(styles["continued"]);
  return (
    <section id={id} className={classNames.join(" ")} aria-labelledby={titleId}>
      <Container>
        <div className={layout === "split" ? styles["split"] : undefined}>
          <div className={styles["header"]}>
            <h2 id={titleId} className={styles["title"]}>
              {title}
            </h2>
            {lead !== undefined && <p className={styles["lead"]}>{lead}</p>}
          </div>
          {children !== undefined && <div className={styles["content"]}>{children}</div>}
        </div>
      </Container>
    </section>
  );
}
