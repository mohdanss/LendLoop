import { v } from "convex/values";
import {
  DEFAULT_MAX_REMINDERS_PER_LOAN,
  DEFAULT_REMINDER_INTERVAL_DAYS,
} from "../lib/domain/constants";
import { addUtcDays, utcToday } from "../lib/domain/dates";
import { MAX_ERROR_SUMMARY_LENGTH } from "../lib/domain/constants";
import { internalMutation, internalQuery } from "./_generated/server";
import { recordAudit } from "./lib/audit";

function reminderPolicy() {
  const interval = Number(
    process.env.REMINDER_INTERVAL_DAYS ?? DEFAULT_REMINDER_INTERVAL_DAYS,
  );
  const max = Number(
    process.env.MAX_REMINDERS_PER_LOAN ?? DEFAULT_MAX_REMINDERS_PER_LOAN,
  );
  return {
    intervalDays: Number.isFinite(interval) && interval > 0 ? interval : 3,
    maxReminders: Number.isFinite(max) && max > 0 ? max : 4,
  };
}

export const listEligibleOverdue = internalQuery({
  args: {
    cursor: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const today = utcToday();
    const { intervalDays, maxReminders } = reminderPolicy();
    const limit = Math.min(Math.max(args.limit ?? 25, 1), 50);
    const scheduled = await ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) =>
        q.eq("status", "scheduled").lt("endDate", today),
      )
      .collect();
    const active = await ctx.db
      .query("loans")
      .withIndex("by_status_and_endDate", (q) =>
        q.eq("status", "active").lt("endDate", today),
      )
      .collect();
    const overdue = [...scheduled, ...active].sort((a, b) =>
      a.endDate === b.endDate ? a._id.localeCompare(b._id) : a.endDate < b.endDate ? -1 : 1,
    );

    let startIndex = 0;
    if (args.cursor) {
      const cursorIndex = overdue.findIndex((loan) => loan._id === args.cursor);
      if (cursorIndex === -1) {
        return {
          loans: [],
          nextCursor: null,
          error: "unknown_cursor",
          policy: { intervalDays, maxReminders, today },
        };
      }
      startIndex = cursorIndex + 1;
    }
    const slice = overdue.slice(startIndex, startIndex + limit);
    const page = [];

    for (const loan of slice) {
      const reminders = await ctx.db
        .query("reminderRecords")
        .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
        .collect();
      const successful = reminders.filter(
        (reminder) =>
          reminder.status === "sent" || reminder.status === "mock_logged",
      );
      if (successful.length >= maxReminders) {
        continue;
      }
      const last = successful.sort((a, b) =>
        (b.sentAt ?? b.createdAt) - (a.sentAt ?? a.createdAt),
      )[0];
      if (last) {
        const lastDate = last.scheduledDate;
        if (addUtcDays(lastDate, intervalDays) > today) {
          continue;
        }
      }
      const idempotencyKey = `overdue:${loan._id}:${today}`;
      const existing = await ctx.db
        .query("reminderRecords")
        .withIndex("by_idempotencyKey", (q) =>
          q.eq("idempotencyKey", idempotencyKey),
        )
        .unique();
      if (existing && existing.status !== "failed") {
        continue;
      }
      const borrower = await ctx.db.get(loan.borrowerId);
      const tool = await ctx.db.get(loan.toolId);
      page.push({
        loanId: loan._id,
        borrowerEmail: borrower?.email ?? "",
        toolName: tool?.name ?? "Tool",
        endDate: loan.endDate,
        startDate: loan.startDate,
        reminderType: "overdue",
        scheduledDate: today,
        idempotencyKey,
      });
    }

    const nextCursor =
      startIndex + limit < overdue.length ? slice[slice.length - 1]?._id ?? null : null;

    return {
      loans: page,
      nextCursor,
      policy: { intervalDays, maxReminders, today },
    };
  },
});

export const normalizeLoanId = internalQuery({
  args: { loanId: v.string() },
  handler: async (ctx, args) => {
    return ctx.db.normalizeId("loans", args.loanId);
  },
});

export const recordReminderOutcome = internalMutation({
  args: {
    loanId: v.id("loans"),
    reminderType: v.string(),
    scheduledDate: v.string(),
    idempotencyKey: v.string(),
    status: v.union(
      v.literal("sent"),
      v.literal("mock_logged"),
      v.literal("failed"),
      v.literal("skipped"),
    ),
    errorSummary: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("reminderRecords")
      .withIndex("by_idempotencyKey", (q) =>
        q.eq("idempotencyKey", args.idempotencyKey),
      )
      .unique();
    if (existing && existing.status !== "failed") {
      return { duplicate: true, reminderId: existing._id };
    }
    const now = Date.now();
    const errorSummary = args.errorSummary?.slice(0, MAX_ERROR_SUMMARY_LENGTH);
    if (args.status === "failed") {
      await recordAudit(ctx, {
        actor: { kind: "integration" },
        action: "reminder.failed",
        targetType: "loan",
        targetId: args.loanId,
        detail: errorSummary,
      });
    }
    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        sentAt: args.status === "failed" ? undefined : now,
        errorSummary,
      });
      return { duplicate: false, reminderId: existing._id };
    }
    const reminderId = await ctx.db.insert("reminderRecords", {
      loanId: args.loanId,
      reminderType: args.reminderType,
      scheduledDate: args.scheduledDate,
      idempotencyKey: args.idempotencyKey,
      status: args.status,
      sentAt: args.status === "failed" ? undefined : now,
      createdAt: now,
      errorSummary,
    });
    return { duplicate: false, reminderId };
  },
});
