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

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];
export type ToolCondition = (typeof TOOL_CONDITIONS)[number];
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export type LoanStatus = (typeof LOAN_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];
export type ListingStatus = (typeof LISTING_STATUSES)[number];
