import { handle } from "@hono/aws-lambda";
import { app } from "./app";

/** Lambda entry point (`handler.handler`). */
export const handler = handle(app);
