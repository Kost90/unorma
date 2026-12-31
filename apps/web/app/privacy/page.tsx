import type { Metadata } from "next";
import { SITE_NAME } from "@/constants";
import { Footer } from "@/features/footer";
import { LegalPage } from "@/features/legal-page";

const TITLE = "Політика конфіденційності";

export const metadata: Metadata = {
  title: `${TITLE} | ${SITE_NAME}`,
  description: `${TITLE} сервісу ${SITE_NAME}.`,
  // TODO: remove together with the placeholder below, when the text is ready.
  robots: { index: false },
};

export default function PrivacyPage() {
  return (
    <>
      <LegalPage title={TITLE}>
        <p>Текст цієї сторінки готується. Незабаром він з’явиться тут.</p>
      </LegalPage>
      <Footer />
    </>
  );
}
