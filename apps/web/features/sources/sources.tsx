import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import styles from "./sources.module.css";

const SOURCES = [
  {
    label: "таблиця відповідності Держстату",
    // The page and not the table itself: the name of the file changes with every version.
    url: "https://stat.gov.ua/uk/page-contents/klasyfikatsiya-vydiv-ekonomichnoyi-diyalnosti-nace-21-ua",
  },
  { label: "Податковий кодекс України", url: "https://zakon.rada.gov.ua/laws/show/2755-17" },
];

export function Sources() {
  return (
    <section className={styles["sources"]} aria-label="Джерела даних">
      <Container>
        <div className={styles["row"]}>
          <p className={styles["label"]}>
            <span className={styles["icon"]}>
              <Icon size={22} strokeWidth={2}>
                <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
                <path d="m9 12 2 2 4-4" />
              </Icon>
            </span>
            Перевірка за офіційними даними:
          </p>
          <ul className={styles["list"]}>
            {SOURCES.map(({ label, url }) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noreferrer" className={styles["link"]}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
