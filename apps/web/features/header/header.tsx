import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { SECTION_IDS } from "@/constants";
import styles from "./header.module.css";
import { Menu } from "./menu";

export function Header() {
  return (
    <header className={styles["header"]}>
      <Container>
        <div className={styles["row"]}>
          <Logo />
          <Menu />
          <div className={styles["action"]}>
            <ButtonLink href={`#${SECTION_IDS.check}`} size="small">
              <span>
                Перевірити<span className={styles["actionDetail"]}> КВЕДи</span>
              </span>
            </ButtonLink>
          </div>
        </div>
      </Container>
    </header>
  );
}
