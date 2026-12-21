export const TOOL_CATEGORIES = [
  "Power tools",
  "Garden",
  "Kitchen",
  "Camping",
  "Hand tools",
  "Automotive",
  "Other",
] as const;

export const TOOL_CONDITIONS = ["New", "Like new", "Good", "Fair"] as const;

export const REQUEST_STATUSES = [
  "pending",
  "approved",
  "declined",
  "cancelled",
] as const;

export const LOAN_STATUSES = [
  "scheduled",
  "active",
  "returned",
  "cancelled",
] as const;

export const USER_ROLES = ["user", "admin"] as const;

export const LISTING_STATUSES = ["active", "removed"] as const;

export const TOOL_NAME_MAX = 80;
export const TOOL_DESCRIPTION_MAX = 500;
export const TOOL_DESCRIPTION_MIN = 12;

export const DEFAULT_REMINDER_INTERVAL_DAYS = 3;
export const DEFAULT_MAX_REMINDERS_PER_LOAN = 4;
export const HMAC_MAX_AGE_SECONDS = 300;

/** Abuse limits. Enforced in Convex mutations, mirrored in the UI where useful. */
export const MAX_LOAN_DAYS = 30;
export const MAX_BOOKING_ADVANCE_DAYS = 365;
export const MAX_ACTIVE_LISTINGS_PER_USER = 50;
export const MAX_PENDING_REQUESTS_PER_USER = 10;
export const ONE_HOUR_MS = 60 * 60 * 1000;
export const RATE_LIMITS = {
  "listing.write": { limit: 30, windowMs: ONE_HOUR_MS },
  "request.create": { limit: 20, windowMs: ONE_HOUR_MS },
  "automation.retry": { limit: 10, windowMs: ONE_HOUR_MS },
} as const;
export type RateLimitedAction = keyof typeof RATE_LIMITS;

/** Retention windows used by the daily purge job. */
export const RETENTION_DAYS = {
  webhookReceipts: 7,
  rateLimits: 1,
  automationEvents: 90,
  auditLogs: 365,
} as const;

/** Inbound integration payloads above this size are rejected before parsing. */
export const MAX_INTEGRATION_BODY_BYTES = 16 * 1024;
export const MAX_ERROR_SUMMARY_LENGTH = 200;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];
export type ToolCondition = (typeof TOOL_CONDITIONS)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type LoanStatus = (typeof LOAN_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];
export type ListingStatus = (typeof LISTING_STATUSES)[number];
