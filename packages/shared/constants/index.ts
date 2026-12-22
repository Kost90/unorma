/** HTTP paths of the API. Shared so web calls exactly the routes api serves. */
export const API_ROUTES = {
  health: "/health",
  edrSearch: "/edr/search",
  mapping: "/mapping",
  check: "/check",
  suggest: "/suggest",
  leads: "/leads",
  subscriptions: "/subscriptions",
} as const;

export type ApiRoute = (typeof API_ROUTES)[keyof typeof API_ROUTES];

export const ENTITY_TYPES = ["fop", "tov"] as const;

/** Single tax (єдиний податок) groups covered by the MVP. */
export const SINGLE_TAX_GROUPS = [1, 2, 3] as const;

// TODO(owner): review the domain values below (draft).

/** How an old КВЕД-2010 code maps to NACE 2.1-UA. */
export const MAPPING_KINDS = ["one-to-one", "split", "not-found"] as const;

/** Status of a code (and of the whole report) after the check. */
export const CHECK_STATUSES = ["ok", "warning", "blocked"] as const;

/** The report's action plan has 3 stages. */
export const ACTION_PLAN_STAGES = [1, 2, 3] as const;

/** Machine-readable `error.code` values of the API error envelope. */
export const API_ERROR_CODES = {
  validation: "validation_error",
  notFound: "not_found",
  /** Any other 4xx, e.g. a body that is too large. */
  rejected: "request_rejected",
  notImplemented: "not_implemented",
  internal: "internal_error",
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

/** Upper bound on codes in one mapping or check request. */
// TODO(owner): pick the real limit.
export const MAX_CODES_PER_REQUEST = 100;
