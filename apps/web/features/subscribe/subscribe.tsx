import { useId } from "react";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { NoWrap } from "@/components/ui/no-wrap";
import { SECTION_IDS } from "@/constants";
import { EmailForm } from "./email-form";
import styles from "./subscribe.module.css";
import { TelegramSubscribe } from "./telegram-subscribe";

export function Subscribe() {
  const titleId = useId();
  return (
    <section id={SECTION_IDS.subscribe} className={styles["section"]} aria-labelledby={titleId}>
      <Container>
        <div className={styles["card"]}>
          <div className={styles["intro"]}>
            <span className={styles["icon"]}>
              <Icon size={26} strokeWidth={2}>
                <path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z" />
                <path d="M10 21h4" />
              </Icon>
            </span>
            <h2 id={titleId} className={styles["title"]}>
              Повідомимо, коли затвердять порядок переходу
            </h2>
            <p className={styles["lead"]}>
              Офіційний порядок зміни КВЕДів на коди <NoWrap>NACE 2.1-UA</NoWrap> ще не затверджено
              — ми повідомимо, щойно він з’явиться.
            </p>
          </div>
          <div className={styles["channels"]}>
            <TelegramSubscribe />
            <p className={styles["divider"]}>або на email</p>
            <EmailForm />
          </div>
        </div>
      </Container>
    </section>
  );
}
