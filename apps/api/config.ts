import { loadConfig } from "./load-config";
import { fetchParameters } from "./parameters";

export const config = await loadConfig(process.env, fetchParameters);
