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

/**
 * "Тип зміни" of the Держстат correspondence table: 1:1, n:1, 1:n and n:m. Taken from the table as it
 * is, not computed from the links: 01.13 is 1:1 there, although a part of 01.19 also moves into it.
 */
export const LINK_KINDS = ["one-to-one", "many-to-one", "one-to-many", "many-to-many"] as const;

/** How an old КВЕД-2010 code maps to NACE 2.1-UA. "not-found": the table has no row for the code. */
export const MAPPING_KINDS = [...LINK_KINDS, "not-found"] as const;

/** Levels of the NACE 2.1-UA hierarchy, from "A" to "01.11". */
export const NACE_LEVELS = ["section", "division", "group", "class"] as const;

/** What a legal rule is about. Each topic has its own schema for the rule's `params`. */
export const RULE_TOPICS = ["single_tax"] as const;

/**
 * What a rule says about a code. "warning": only a part of the activity is affected. "allowed": the
 * rule lists what is permitted, so every code it does not list is blocked.
 */
export const RULE_EFFECTS = ["blocked", "warning", "allowed"] as const;

/** Status of a code (and of the whole report) after the check. */
export const CHECK_STATUSES = ["ok", "warning", "blocked"] as const;

/** The report's action plan has 3 stages. */
export const ACTION_PLAN_STAGES = [1, 2, 3] as const;

export const SUBSCRIPTION_CHANNELS = ["email", "telegram"] as const;

/** "pending": the subscriber has not confirmed yet (for Telegram, has not opened the bot). */
export const SUBSCRIPTION_STATUSES = ["pending", "active", "unsubscribed"] as const;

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
