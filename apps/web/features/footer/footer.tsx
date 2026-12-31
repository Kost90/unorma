import { Container } from "@/components/ui/container";
import { Logo } from "@/components/ui/logo";
import { NoWrap } from "@/components/ui/no-wrap";
import { SITE_NAME } from "@/constants";
import { DeveloperBadge } from "./developer-badge";
import styles from "./footer.module.css";

const LEGAL_LINKS = [
  { href: "/privacy", label: "Політика конфіденційності" },
  { href: "/terms", label: "Умови використання" },
];

/** The legal pages open in a new tab: leaving the home page would clear the report and the lead form. */
export function Footer() {
  return (
    <footer className={styles["footer"]}>
      <Container>
        <div className={styles["content"]}>
          <div className={styles["row"]}>
            <Logo />
            <p className={styles["about"]}>
              Онлайн-перевірка КВЕДів і переходу на нову класифікацію <NoWrap>NACE 2.1-UA</NoWrap>{" "}
              для ФОП і ТОВ.
            </p>
            <nav className={styles["nav"]} aria-label="Правова інформація">
              {LEGAL_LINKS.map(({ href, label }) => (
                <a key={href} href={href} target="_blank" rel="noopener" className={styles["link"]}>
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <DeveloperBadge />
          <div className={styles["bottom"]}>
            <p className={styles["disclaimer"]}>
              Результати перевірки мають інформаційний характер і не є юридичною консультацією.
            </p>
            <p>© 2027 {SITE_NAME}</p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
