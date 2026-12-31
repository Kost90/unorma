import type { ReactNode } from "react";
import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import styles from "./legal-page.module.css";

type LegalPageProps = { title: string; children: ReactNode };

/** Has its own header: the menu of the home page links to sections that are not here. */
export function LegalPage({ title, children }: LegalPageProps) {
  return (
    <>
      <header className={styles["header"]}>
        <Container>
          <div className={styles["row"]}>
            <Logo />
          </div>
        </Container>
      </header>
      <main className={styles["main"]}>
        <Container>
          <div className={styles["content"]}>
            <h1 className={styles["title"]}>{title}</h1>
            {children}
          </div>
        </Container>
      </main>
    </>
  );
}
