type LogFields = Readonly<Record<string, string | number>>;

/** Never pass bodies, query strings, IP addresses or error messages: they are or may hold personal data. */
export function log(level: "info" | "error", fields: LogFields) {
  console[level](JSON.stringify({ level, ...fields }));
}
