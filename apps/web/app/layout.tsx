import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { SITE_NAME } from "@/constants";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin", "cyrillic"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: SITE_NAME,
  description: "Перевірка КВЕД-2010 → NACE 2.1-UA і права на єдиний податок",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk" className={manrope.variable}>
      <body>{children}</body>
    </html>
  );
}
