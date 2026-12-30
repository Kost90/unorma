import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { NoWrap } from "@/components/ui/no-wrap";
import { SECTION_IDS } from "@/constants";
import styles from "./hero.module.css";

/** `children`: the check form, which is a feature of its own. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <section id={SECTION_IDS.top} className={styles["hero"]}>
      <div className={styles["decor"]} aria-hidden="true" />
      <Container>
        <div className={styles["intro"]}>
          <h1 className={styles["title"]}>
            <span className={styles["eyebrow"]}>
              Перевірка КВЕДів за новою класифікацією <NoWrap>NACE 2.1-UA</NoWrap>
            </span>{" "}
            Ваш бізнес — <span className={styles["highlight"]}>у нормі</span>
          </h1>
          <p className={styles["lead"]}>
            З 1 січня 2027 року на зміну <NoWrap>КВЕД-2010</NoWrap> приходить нова класифікація
            видів економічної діяльності <NoWrap>NACE 2.1-UA</NoWrap>. Перевірте безкоштовно за 2
            хвилини, яким новим кодам відповідають ваші КВЕДи, чи збережеться право на єдиний
            податок і що робити далі.
          </p>
        </div>
        {children}
      </Container>
    </section>
  );
}
