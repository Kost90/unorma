/** Covers the retries too. Below the 10 s the Lambda has to start, so the log shows this error and not a bare timeout. */
const TIMEOUT_MS = 5000;

/** Names that do not exist are missing from the result; the config schema reports them. */
export async function fetchParameters(names: string[]): Promise<ReadonlyMap<string, string>> {
  const { GetParametersCommand, SSMClient } = await import("@aws-sdk/client-ssm");
  const { Parameters = [] } = await new SSMClient().send(
    new GetParametersCommand({ Names: names, WithDecryption: true }),
    { abortSignal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  return new Map(
    Parameters.flatMap(({ Name, Value }) =>
      Name !== undefined && Value !== undefined ? [[Name, Value] as const] : [],
    ),
  );
}
