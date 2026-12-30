import { Container } from "@/components/ui/container";
import { SECTION_IDS, SITE_NAME } from "@/constants";
import styles from "./header.module.css";

const NAV_LINKS = [
  { sectionId: SECTION_IDS.howItWorks, label: "Як це працює" },
  { sectionId: SECTION_IDS.report, label: "Що перевіряємо" },
  { sectionId: SECTION_IDS.audience, label: "Для бухгалтерів" },
  { sectionId: SECTION_IDS.faq, label: "Питання" },
  { sectionId: SECTION_IDS.check, label: "Перевірити КВЕДи" },
];

export function Header() {
  return (
    <header className={styles["header"]}>
      <Container>
        <div className={styles["row"]}>
          <a href={`#${SECTION_IDS.top}`} className={styles["logo"]}>
            {SITE_NAME}
          </a>
          {/* TODO: a burger menu for narrow screens, where the links are hidden. */}
          <nav className={styles["nav"]} aria-label="Головне меню">
            {NAV_LINKS.map(({ sectionId, label }) => (
              <a key={sectionId} href={`#${sectionId}`} className={styles["link"]}>
                {label}
              </a>
            ))}
          </nav>
        </div>
      </Container>
    </header>
  );
}
