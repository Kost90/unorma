/** The state of data that loads in the browser. */
export type LoadState<T> = { status: "idle" | "loading" | "error" } | { status: "ready"; data: T };
