import { Container } from "@/components/ui/container";
import { SITE_NAME } from "@/constants";
import styles from "./footer.module.css";

export function Footer() {
  return (
    <footer className={styles["footer"]}>
      <Container>
        <p>
          Результати перевірки мають інформаційний характер і не є юридичною консультацією.
          <br />© 2026 {SITE_NAME}
        </p>
      </Container>
    </footer>
  );
}
