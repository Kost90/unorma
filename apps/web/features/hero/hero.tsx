import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { SECTION_IDS } from "@/constants";
import styles from "./hero.module.css";

/** `children`: the check form, which is a feature of its own. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <section id={SECTION_IDS.top} className={styles["hero"]}>
      <Container>
        <h1 className={styles["title"]}>Ваш бізнес — у нормі</h1>
        <div className={styles["form"]}>{children}</div>
      </Container>
    </section>
  );
}
