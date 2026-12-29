import { handle } from "@hono/aws-lambda";
import { createApp } from "./app";
import { config } from "./config";

export const handler = handle(createApp(config));
