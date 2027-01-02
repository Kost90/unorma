export const API_ROUTES = {
  health: "/health",
  mapping: "/mapping",
  check: "/check",
  suggest: "/suggest",
  leads: "/leads",
  emailSubscriptions: "/email-subscriptions",
  telegram: "/telegram",
} as const;

export type ApiRoute = (typeof API_ROUTES)[keyof typeof API_ROUTES];

/** Carries the token of the Turnstile widget to the routes that check for bots. */
export const TURNSTILE_HEADER = "X-Turnstile-Token";

export const ENTITY_TYPES = ["fop", "tov"] as const;

export const SINGLE_TAX_GROUPS = [1, 2, 3] as const;

/**
 * "Тип зміни" of the Держстат correspondence table: 1:1, n:1, 1:n and n:m. Taken from the table as it
 * is, not computed from the links: 01.13 is 1:1 there, although a part of 01.19 also moves into it.
 */
export const LINK_KINDS = ["one-to-one", "many-to-one", "one-to-many", "many-to-many"] as const;

/** "not-found": the table has no row for the code. */
export const MAPPING_KINDS = [...LINK_KINDS, "not-found"] as const;

export const NACE_LEVELS = ["section", "division", "group", "class"] as const;

/** Each topic has its own schema for the rule's `params`. */
export const RULE_TOPICS = ["single_tax"] as const;

/**
 * What a rule says about a code. "warning": only a part of the activity is affected. "allowed": the
 * rule lists what is permitted, so every code it does not list is blocked.
 */
export const RULE_EFFECTS = ["blocked", "warning", "allowed"] as const;

/** Why a rule limits a code. "partly-…": only the part of the activity named in the condition. */
export const FINDING_REASONS = [
  "forbidden",
  "partly-forbidden",
  "partly-allowed",
  "not-in-allowed-list",
] as const;

export const CHECK_STATUSES = ["ok", "warning", "blocked"] as const;

export const ACTION_PLAN_STAGES = [1, 2, 3] as const;

export const SUBSCRIPTION_CHANNELS = ["email", "telegram"] as const;

/** "pending": the email is not confirmed yet. A Telegram subscription is active from the start. */
export const SUBSCRIPTION_STATUSES = ["pending", "active", "unsubscribed"] as const;

export const API_ERROR_CODES = {
  validation: "validation_error",
  notFound: "not_found",
  /** Any other 4xx, e.g. a body that is too large. */
  rejected: "request_rejected",
  notImplemented: "not_implemented",
  internal: "internal_error",
  /** Too many requests from one IP. */
  rateLimited: "rate_limited",
  /** The Turnstile token is missing, wrong, expired or already used. The client needs a new one. */
  botCheckFailed: "bot_check_failed",
  /** Turnstile did not answer or rejected our key. */
  botCheckUnavailable: "bot_check_unavailable",
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

export const MAX_CODES_PER_REQUEST = 7;

export const MAX_LEAD_NAME_LENGTH = 200;

/** Who can be on the single tax: a legal entity only in group 3 (ПКУ, 291.4). */
export const SINGLE_TAX_PROFILES = [
  { entityType: "fop", taxGroup: 1 },
  { entityType: "fop", taxGroup: 2 },
  { entityType: "fop", taxGroup: 3 },
  { entityType: "tov", taxGroup: 3 },
] as const;

export type SingleTaxProfile = (typeof SINGLE_TAX_PROFILES)[number];
