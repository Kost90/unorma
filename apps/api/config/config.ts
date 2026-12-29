import { fetchParameters } from "../lib/parameters";
import { loadConfig } from "./load-config";

export const config = await loadConfig(process.env, fetchParameters);
