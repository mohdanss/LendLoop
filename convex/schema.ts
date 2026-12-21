import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  LISTING_STATUSES,
  LOAN_STATUSES,
  REQUEST_STATUSES,
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  USER_ROLES,
} from "../lib/domain/constants";

const roleValidator = v.union(
  ...USER_ROLES.map((role) => v.literal(role)),
);
const categoryValidator = v.union(
  ...TOOL_CATEGORIES.map((category) => v.literal(category)),
);
const conditionValidator = v.union(
  ...TOOL_CONDITIONS.map((condition) => v.literal(condition)),
);
const listingStatusValidator = v.union(
  ...LISTING_STATUSES.map((status) => v.literal(status)),
);
const requestStatusValidator = v.union(
  ...REQUEST_STATUSES.map((status) => v.literal(status)),
);
const loanStatusValidator = v.union(
  ...LOAN_STATUSES.map((status) => v.literal(status)),
);

export default defineSchema({
  users: defineTable({
    clerkUserId: v.string(),
    email: v.string(),
    displayName: v.string(),
    role: roleValidator,
    isTrustedLender: v.boolean(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerkUserId", ["clerkUserId"])
    .index("by_email", ["email"])
    .index("by_role", ["role"])
    .index("by_trusted", ["isTrustedLender"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: categoryValidator,
    condition: conditionValidator,
    description: v.string(),
    listingStatus: listingStatusValidator,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_owner_and_listingStatus", ["ownerId", "listingStatus"])
    .index("by_category", ["category"])
    .index("by_listingStatus", ["listingStatus"])
    .index("by_listingStatus_and_category", ["listingStatus", "category"]),

  borrowRequests: defineTable({
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: requestStatusValidator,
    createdAt: v.number(),
    updatedAt: v.number(),
    respondedAt: v.optional(v.number()),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_tool", ["toolId"])
    .index("by_tool_and_status", ["toolId", "status"])
    .index("by_borrower_and_status", ["borrowerId", "status"])
    .index("by_lender_and_status", ["lenderId", "status"]),

  loans: defineTable({
    toolId: v.id("tools"),
    requestId: v.id("borrowRequests"),
    borrowerId: v.id("users"),
    lenderId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatusValidator,
    approvedAt: v.number(),
    activatedAt: v.optional(v.number()),
    returnedAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_lender", ["lenderId"])
    .index("by_tool", ["toolId"])
    .index("by_request", ["requestId"])
    .index("by_status", ["status"])
    .index("by_tool_and_status", ["toolId", "status"])
    .index("by_endDate", ["endDate"])
    .index("by_status_and_endDate", ["status", "endDate"]),

  automationEvents: defineTable({
    eventId: v.string(),
    requestId: v.optional(v.id("borrowRequests")),
    loanId: v.optional(v.id("loans")),
    eventType: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("retrying"),
      v.literal("delivered"),
      v.literal("mock_logged"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    recipientId: v.id("users"),
    attemptCount: v.number(),
    lastAttemptAt: v.optional(v.number()),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
    errorSummary: v.optional(v.string()),
    externalExecutionId: v.optional(v.string()),
  })
    .index("by_eventId", ["eventId"])
    .index("by_status", ["status"])
    .index("by_request", ["requestId"])
    .index("by_loan", ["loanId"])
    .index("by_recipient", ["recipientId"])
    .index("by_createdAt", ["createdAt"]),

  reminderRecords: defineTable({
    loanId: v.id("loans"),
    reminderType: v.string(),
    scheduledDate: v.string(),
    idempotencyKey: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("sent"),
      v.literal("mock_logged"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
    errorSummary: v.optional(v.string()),
  })
    .index("by_loan", ["loanId"])
    .index("by_idempotencyKey", ["idempotencyKey"])
    .index("by_status", ["status"])
    .index("by_loan_and_scheduledDate", ["loanId", "scheduledDate"]),

  webhookReceipts: defineTable({
    eventId: v.string(),
    source: v.string(),
    createdAt: v.number(),
  }).index("by_eventId", ["eventId"]),

  // Append-only record of privileged and state-changing actions. IDs only, no
  // personal data, so it can be kept longer than the data it describes.
  auditLogs: defineTable({
    actorId: v.optional(v.id("users")),
    actorType: v.union(
      v.literal("user"),
      v.literal("admin"),
      v.literal("system"),
      v.literal("integration"),
    ),
    action: v.string(),
    targetType: v.string(),
    targetId: v.optional(v.string()),
    detail: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_createdAt", ["createdAt"])
    .index("by_action", ["action"])
    .index("by_actor", ["actorId"]),

  // Fixed-window counters for per-user abuse limits (see convex/lib/rateLimit.ts).
  rateLimits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("by_key", ["key"]),
});
