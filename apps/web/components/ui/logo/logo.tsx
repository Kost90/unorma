"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTION_IDS, SITE_NAME } from "@/constants";
import styles from "./logo.module.css";

/** `app/icon.svg`, `app/favicon.ico` and `app/apple-icon.png` show the same mark: change them together. */
export function Logo() {
  const isHome = usePathname() === "/";
  const linkProps = {
    className: styles["logo"],
    "aria-label": `${SITE_NAME} — на головну`,
    children: (
      <>
        <span className={styles["mark"]}>U</span>
        <span className={styles["name"]}>{SITE_NAME.toLowerCase()}</span>
      </>
    ),
  };
  // A plain anchor on the home page: the browser scrolls up and moves the start of the Tab order there too.
  return isHome ? (
    <a href={`#${SECTION_IDS.top}`} {...linkProps} />
  ) : (
    <Link href="/" {...linkProps} />
  );
}
