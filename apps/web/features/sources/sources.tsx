import { Container } from "@/components/ui/container";
import styles from "./sources.module.css";

export function Sources() {
  return (
    <section className={styles["sources"]} aria-label="Джерела даних">
      <Container>
        <p>
          Перевірка за офіційними даними: таблиця відповідності Держстату, Податковий кодекс України
        </p>
      </Container>
    </section>
  );
}
