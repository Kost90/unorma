import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_NAME } from "@/constants";
import "./globals.css";

const SITE_URL = "https://unorma.com.ua";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" is the path of the current page, so every page gets its own canonical URL.
  alternates: { canonical: "./" },
  title: `Нові КВЕД 2027: перевірка переходу на NACE 2.1-UA | ${SITE_NAME}`,
  description:
    "Безкоштовно перевірте, яким кодам NACE 2.1-UA відповідають ваші КВЕДи з 2027 року, чи збережеться єдиний податок і що робити ФОП та ТОВ. Результат за 2 хвилини.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The attribute keeps the smooth scroll for anchors only: Next.js turns it off when the route changes.
    <html lang="uk" className={manrope.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
