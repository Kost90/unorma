import { useId } from "react";
import { Container } from "@/components/ui/container";
import { NoWrap } from "@/components/ui/no-wrap";
import styles from "./lawyer-help.module.css";
import { LeadForm } from "./lead-form";

export function LawyerHelp() {
  const titleId = useId();
  return (
    <section className={styles["section"]} aria-labelledby={titleId}>
      <Container>
        <div className={styles["card"]}>
          <div className={styles["intro"]}>
            <h2 id={titleId} className={styles["title"]}>
              Потрібна допомога зі зміною КВЕДів?
            </h2>
            <p className={styles["lead"]}>
              Юрист підготує документи для зміни КВЕДів у ЄДР і супроводить перехід на{" "}
              <NoWrap>NACE 2.1-UA</NoWrap>.
            </p>
          </div>
          <LeadForm />
        </div>
      </Container>
    </section>
  );
}
