import { handle } from "@hono/aws-lambda";
import { createApp } from "./app";
import { config } from "./config/config";
import { lazyRepository } from "./lib/repository";

export const handler = handle(createApp(config, lazyRepository(config.databaseUrl)));
