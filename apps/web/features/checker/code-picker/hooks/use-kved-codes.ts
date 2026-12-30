import type { KvedEntry } from "@unorma/shared/schemas";
import { useState } from "react";
import type { LoadState } from "@/types";
import { loadKvedCodes } from "../lib/load-kved-codes";

/** Loads nothing until `load` is called: most visitors only read the page. `load` also retries after an error. */
export function useKvedCodes() {
  const [state, setState] = useState<LoadState<readonly KvedEntry[]>>({ status: "idle" });

  async function load() {
    if (state.status === "loading" || state.status === "ready") return;
    setState({ status: "loading" });
    try {
      setState({ status: "ready", data: await loadKvedCodes() });
    } catch {
      setState({ status: "error" });
    }
  }

  return { state, load };
}
