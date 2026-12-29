import type { ApiGatewayRequestContextV2, LambdaContext } from "@hono/aws-lambda";

export type AppEnv = {
  /** Set by the Lambda adapter; empty in local development. */
  Bindings: {
    lambdaContext?: LambdaContext;
    requestContext?: ApiGatewayRequestContextV2;
  };
  Variables: { requestId: string };
};
