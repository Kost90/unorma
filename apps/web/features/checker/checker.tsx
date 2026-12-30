"use client";

import type { KvedEntry } from "@unorma/shared/schemas";
import { useState } from "react";
import { SECTION_IDS } from "@/constants";
import styles from "./checker.module.css";
import { CodePicker } from "./code-picker";

export function Checker() {
  const [codes, setCodes] = useState<KvedEntry[]>([]);

  // TODO: send the codes to POST /mapping and show the report (a `report/` submodule).
  return (
    <div id={SECTION_IDS.check} className={styles["card"]}>
      <CodePicker value={codes} onChange={setCodes} />
    </div>
  );
}
