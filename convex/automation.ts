import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { signBody, signedHeaderRecord } from "../lib/domain/hmac";
import { internal } from "./_generated/api";
import {
  internalAction,
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { MAX_ERROR_SUMMARY_LENGTH } from "../lib/domain/constants";
import { recordAudit } from "./lib/audit";
import {
  getCurrentUser,
  hasAdminRole,
  requireAdmin,
  requireUser,
} from "./lib/auth";
import { fail } from "./lib/errors";
import { enforceRateLimit } from "./lib/rateLimit";

const MAX_ATTEMPTS = 5;
const WEBHOOK_TIMEOUT_MS = 10_000;

/**
 * The webhook target must be HTTPS, except for a loopback address used in local
 * development. This stops a mis-set variable from sending signed payloads (and
 * recipient emails) over plain HTTP to a remote host.
 */
function isAllowedWebhookUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return true;
    return (
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    );
  } catch {
    return false;
  }
}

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

export const getEventForDispatch = internalQuery({
  args: { automationEventId: v.id("automationEvents") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.automationEventId);
    if (!event) return null;
    const recipient = await ctx.db.get(event.recipientId);
    const request = event.requestId ? await ctx.db.get(event.requestId) : null;
    const loan = event.loanId ? await ctx.db.get(event.loanId) : null;
    const toolId = request?.toolId ?? loan?.toolId;
    const tool = toolId ? await ctx.db.get(toolId) : null;
    return {
      event,
      recipientEmail: recipient?.email ?? "",
      recipientId: recipient?._id,
      toolId: tool?._id,
      toolName: tool?.name ?? "Tool",
      requestStatus: request?.status,
      startDate: request?.startDate ?? loan?.startDate,
      endDate: request?.endDate ?? loan?.endDate,
    };
  },
});

export const markAttempt = internalMutation({
  args: {
    automationEventId: v.id("automationEvents"),
    status: v.union(
      v.literal("retrying"),
      v.literal("delivered"),
      v.literal("mock_logged"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    errorSummary: v.optional(v.string()),
    externalExecutionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.automationEventId);
    if (!event) return;
    if (
      event.status === "delivered" ||
      event.status === "mock_logged" ||
      event.status === "skipped"
    ) {
      return;
    }
    const now = Date.now();
    const terminal =
      args.status === "delivered" ||
      args.status === "mock_logged" ||
      args.status === "failed" ||
      args.status === "skipped";
    await ctx.db.patch(event._id, {
      status: args.status,
      attemptCount: event.attemptCount + 1,
      lastAttemptAt: now,
      completedAt: terminal ? now : undefined,
      errorSummary: args.errorSummary,
      externalExecutionId: args.externalExecutionId,
    });
  },
});

export const dispatchEvent = internalAction({
  args: { automationEventId: v.id("automationEvents") },
  handler: async (ctx, args) => {
    const payload = await ctx.runQuery(internal.automation.getEventForDispatch, {
      automationEventId: args.automationEventId,
    });
    if (!payload) return;
    if (
      payload.event.status === "delivered" ||
      payload.event.status === "mock_logged" ||
      payload.event.status === "skipped"
    ) {
      return;
    }

    const webhookUrl = process.env.N8N_REQUEST_WEBHOOK_URL;
    const secret = process.env.N8N_WEBHOOK_SIGNING_SECRET;
    if (!webhookUrl || !secret) {
      await ctx.runMutation(internal.automation.markAttempt, {
        automationEventId: args.automationEventId,
        status: "skipped",
        errorSummary: "Notification skipped because automation is not configured",
      });
      return;
    }

    if (!isAllowedWebhookUrl(webhookUrl)) {
      await ctx.runMutation(internal.automation.markAttempt, {
        automationEventId: args.automationEventId,
        status: "failed",
        errorSummary: "Webhook URL must use HTTPS",
      });
      return;
    }

    // Data minimisation: only what the workflow needs to compose one message.
    // No user IDs, no names, no tool IDs, no descriptions.
    const body = {
      eventId: payload.event.eventId,
      eventType: payload.event.eventType,
      requestId: payload.event.requestId ?? null,
      loanId: payload.event.loanId ?? null,
      recipientEmail: payload.recipientEmail || null,
      toolName: payload.toolName,
      requestStatus: payload.requestStatus ?? null,
      startDate: payload.startDate ?? null,
      endDate: payload.endDate ?? null,
      eventTimestamp: Date.now(),
    };
    const rawBody = JSON.stringify(body);
    const signed = await signBody(secret, rawBody, payload.event.eventId);

    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: signedHeaderRecord(signed),
        body: rawBody,
        // Never follow redirects: a redirect would replay the signed body and
        // recipient email to a host we did not configure.
        redirect: "manual",
        signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
      });
      const text = await response.text();
      if (!response.ok) {
        throw new Error(`Webhook responded with ${response.status}`);
      }
      let parsed: { status?: string; executionId?: string } = {};
      try {
        parsed = text ? (JSON.parse(text) as typeof parsed) : {};
      } catch {
        parsed = {};
      }
      const status =
        parsed.status === "mock_logged" ? "mock_logged" : "delivered";
      await ctx.runMutation(internal.automation.markAttempt, {
        automationEventId: args.automationEventId,
        status,
        externalExecutionId: parsed.executionId,
      });
    } catch {
      const nextAttempt = payload.event.attemptCount + 1;
      if (nextAttempt >= MAX_ATTEMPTS) {
        await ctx.runMutation(internal.automation.markAttempt, {
          automationEventId: args.automationEventId,
          status: "failed",
          errorSummary: "Notification delivery failed after retries",
        });
        return;
      }
      await ctx.runMutation(internal.automation.markAttempt, {
        automationEventId: args.automationEventId,
        status: "retrying",
        errorSummary: "Notification retry scheduled",
      });
      const delayMs = Math.min(60_000, 1000 * 2 ** nextAttempt);
      await ctx.scheduler.runAfter(delayMs, internal.automation.dispatchEvent, {
        automationEventId: args.automationEventId,
      });
    }
  },
});

export const retryPending = internalMutation({
  args: {},
  handler: async (ctx) => {
    const pending = await ctx.db
      .query("automationEvents")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(20);
    const retrying = await ctx.db
      .query("automationEvents")
      .withIndex("by_status", (q) => q.eq("status", "retrying"))
      .take(20);
    for (const event of [...pending, ...retrying]) {
      if (event.attemptCount >= MAX_ATTEMPTS) {
        await ctx.db.patch(event._id, {
          status: "failed",
          completedAt: Date.now(),
          errorSummary: "Notification delivery failed after retries",
        });
        continue;
      }
      await ctx.scheduler.runAfter(0, internal.automation.dispatchEvent, {
        automationEventId: event._id,
      });
    }
  },
});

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
  requestId: import("./_generated/dataModel").Id<"borrowRequests">,
  userId: import("./_generated/dataModel").Id<"users">,
) {
  const request = await ctx.db.get(requestId);
  return Boolean(
    request && (request.borrowerId === userId || request.lenderId === userId),
  );
}

async function loanVisible(
  ctx: Parameters<typeof requireUser>[0],
  loanId: import("./_generated/dataModel").Id<"loans">,
  userId: import("./_generated/dataModel").Id<"users">,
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

export const applyWriteback = internalMutation({
  args: {
    eventId: v.string(),
    status: v.union(
      v.literal("delivered"),
      v.literal("mock_logged"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    errorSummary: v.optional(v.string()),
    externalExecutionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db
      .query("automationEvents")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (!event) {
      return { ok: false, reason: "unknown_event" };
    }
    if (
      event.status === "delivered" ||
      event.status === "mock_logged" ||
      event.status === "skipped"
    ) {
      return { ok: true, duplicate: true };
    }
    await ctx.db.patch(event._id, {
      status: args.status,
      errorSummary: args.errorSummary?.slice(0, MAX_ERROR_SUMMARY_LENGTH),
      externalExecutionId: args.externalExecutionId?.slice(0, 64),
      completedAt: Date.now(),
    });
    return { ok: true, duplicate: false };
  },
});

/** Makes an n8n workflow failure visible in the admin audit log. */
export const recordWorkflowFailure = internalMutation({
  args: {
    errorSummary: v.string(),
    executionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await recordAudit(ctx, {
      actor: { kind: "integration" },
      action: "automation.workflow_failed",
      targetType: "n8nExecution",
      targetId: args.executionId?.slice(0, 64),
      detail: args.errorSummary.slice(0, MAX_ERROR_SUMMARY_LENGTH),
    });
  },
});

export const recordReceipt = internalMutation({
  args: { eventId: v.string(), source: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("webhookReceipts")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .unique();
    if (existing) {
      return { duplicate: true };
    }
    await ctx.db.insert("webhookReceipts", {
      eventId: args.eventId,
      source: args.source,
      createdAt: Date.now(),
    });
    return { duplicate: false };
  },
});
