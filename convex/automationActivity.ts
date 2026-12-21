import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { recordAudit } from "./lib/audit";
import {
  getCurrentUser,
  hasAdminRole,
  requireAdmin,
  requireUser,
} from "./lib/auth";
import { fail } from "./lib/errors";
import { enforceRateLimit } from "./lib/rateLimit";

/**
 * Viewer-facing automation: what a user or admin can see about notification
 * history, plus the manual retry. The delivery pipeline itself is in
 * automation.ts.
 */

function publicAutomationEvent(event: {
  _id: string;
  eventId: string;
  eventType: string;
  status: string;
  createdAt: number;
  completedAt?: number;
  errorSummary?: string;
  attemptCount: number;
}) {
  return {
    _id: event._id,
    eventType: event.eventType,
    status: event.status,
    createdAt: event.createdAt,
    completedAt: event.completedAt,
    attemptCount: event.attemptCount,
    summary: summarizeEvent(event.eventType, event.status, event.errorSummary),
  };
}

function summarizeEvent(
  eventType: string,
  status: string,
  errorSummary?: string,
): string {
  if (status === "failed") {
    return errorSummary ?? "Automation failed";
  }
  if (status === "skipped") {
    return errorSummary ?? "Notification skipped because automation is not configured";
  }
  if (status === "mock_logged") {
    return "Notification logged locally because email is not configured";
  }
  if (status === "pending" || status === "retrying") {
    return "Notification retry scheduled";
  }
  if (status === "delivered") {
    if (eventType.startsWith("reminder")) return "Borrower reminder sent";
    return "Request notification sent";
  }
  return "Automation updated";
}

export const retryFailed = mutation({
  args: { automationEventId: v.id("automationEvents") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const event = await ctx.db.get(args.automationEventId);
    if (!event) fail("Automation event not found.");
    const canSee =
      hasAdminRole(user) ||
      event.recipientId === user._id ||
      (event.requestId
        ? await requestVisible(ctx, event.requestId, user._id)
        : false) ||
      (event.loanId ? await loanVisible(ctx, event.loanId, user._id) : false);
    if (!canSee) fail("You cannot retry this automation event.");
    if (event.status !== "failed") {
      fail("Only failed automation events can be retried.");
    }
    await enforceRateLimit(ctx, user._id, "automation.retry");
    await ctx.db.patch(event._id, {
      status: "pending",
      attemptCount: 0,
      errorSummary: undefined,
      completedAt: undefined,
    });
    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "automation.retry_requested",
      targetType: "automationEvent",
      targetId: event._id,
    });
    await ctx.scheduler.runAfter(0, internal.automation.dispatchEvent, {
      automationEventId: event._id,
    });
  },
});

async function requestVisible(
  ctx: Parameters<typeof requireUser>[0],
  requestId: Id<"borrowRequests">,
  userId: Id<"users">,
) {
  const request = await ctx.db.get(requestId);
  return Boolean(
    request && (request.borrowerId === userId || request.lenderId === userId),
  );
}

async function loanVisible(
  ctx: Parameters<typeof requireUser>[0],
  loanId: Id<"loans">,
  userId: Id<"users">,
) {
  const loan = await ctx.db.get(loanId);
  return Boolean(loan && (loan.borrowerId === userId || loan.lenderId === userId));
}

export const listForRequest = query({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) return [];
    if (
      request.borrowerId !== user._id &&
      request.lenderId !== user._id &&
      !hasAdminRole(user)
    ) {
      fail("You cannot view automation for this request.");
    }
    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_request", (q) => q.eq("requestId", args.requestId))
      .collect();
    return events
      .sort((a, b) => b.createdAt - a.createdAt)
      .map(publicAutomationEvent);
  },
});

export const listForLoan = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) return [];
    if (
      loan.borrowerId !== user._id &&
      loan.lenderId !== user._id &&
      !hasAdminRole(user)
    ) {
      fail("You cannot view automation for this loan.");
    }
    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .collect();
    const reminders = await ctx.db
      .query("reminderRecords")
      .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
      .collect();
    const reminderEvents = reminders.map((reminder) => ({
      _id: reminder._id,
      eventType: `reminder.${reminder.reminderType}`,
      status: reminder.status === "sent" ? "delivered" : reminder.status,
      createdAt: reminder.createdAt,
      completedAt: reminder.sentAt,
      attemptCount: 1,
      summary:
        reminder.status === "failed"
          ? "Reminder delivery failed"
          : reminder.status === "mock_logged"
            ? "Reminder logged locally because email is not configured"
            : reminder.status === "sent"
              ? "Borrower reminder sent"
              : "Reminder recorded",
    }));
    return [...events.map(publicAutomationEvent), ...reminderEvents].sort(
      (a, b) => b.createdAt - a.createdAt,
    );
  },
});

export const listRecentForViewer = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) return [];
    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_recipient", (q) => q.eq("recipientId", user._id))
      .order("desc")
      .take(8);
    return events.map(publicAutomationEvent);
  },
});

export const adminList = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db
      .query("automationEvents")
      .withIndex("by_createdAt")
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...page,
      page: page.page.map((event) => ({
        ...publicAutomationEvent(event),
        eventId: event.eventId,
      })),
    };
  },
});
