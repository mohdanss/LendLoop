import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { isOverdueLoan, utcToday } from "../lib/domain/dates";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { recordAudit } from "./lib/audit";
import { hasAdminRole, requireUser } from "./lib/auth";
import { assertFound, fail } from "./lib/errors";
import { enqueueAutomationEvent } from "./lib/outbox";

function presentLoan(
  loan: Doc<"loans">,
  extras: {
    toolName: string;
    borrowerName: string;
    lenderName: string;
    category: string;
  },
) {
  const overdue = isOverdueLoan(loan.status, loan.endDate, utcToday());
  return {
    _id: loan._id,
    toolId: loan.toolId,
    requestId: loan.requestId,
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    displayStatus: overdue ? "overdue" : loan.status,
    overdue,
    approvedAt: loan.approvedAt,
    activatedAt: loan.activatedAt,
    returnedAt: loan.returnedAt,
    createdAt: loan.createdAt,
    updatedAt: loan.updatedAt,
    ...extras,
  };
}

async function hydrateLoan(
  ctx: Parameters<typeof requireUser>[0],
  loan: Doc<"loans">,
  viewerId?: Doc<"users">["_id"],
) {
  const tool = await ctx.db.get(loan.toolId);
  const borrower = await ctx.db.get(loan.borrowerId);
  const lender = await ctx.db.get(loan.lenderId);
  return {
    ...presentLoan(loan, {
      toolName: tool?.name ?? "Removed tool",
      category: tool?.category ?? "Other",
      borrowerName: borrower?.displayName ?? "Neighbor",
      lenderName: lender?.displayName ?? "Neighbor",
    }),
    isLender: viewerId === loan.lenderId,
    isBorrower: viewerId === loan.borrowerId,
  };
}

export const confirmPickup = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = assertFound(await ctx.db.get(args.loanId), "Loan not found.");
    if (loan.lenderId !== user._id) {
      fail("Only the lender can confirm pickup.");
    }
    if (loan.status !== "scheduled") {
      fail("Only scheduled loans can be marked as picked up.");
    }
    const now = Date.now();
    await ctx.db.patch(loan._id, {
      status: "active",
      activatedAt: now,
      updatedAt: now,
    });
    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "loan.picked_up",
      targetType: "loan",
      targetId: loan._id,
    });
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = assertFound(await ctx.db.get(args.loanId), "Loan not found.");
    if (loan.lenderId !== user._id) {
      fail("Only the lender can mark this tool as returned.");
    }
    if (loan.status !== "scheduled" && loan.status !== "active") {
      fail("This loan is already closed.");
    }
    const now = Date.now();
    await ctx.db.patch(loan._id, {
      status: "returned",
      returnedAt: now,
      updatedAt: now,
    });
    await enqueueAutomationEvent(ctx, {
      eventType: "loan.returned",
      recipientId: loan.borrowerId,
      loanId: loan._id,
      requestId: loan.requestId,
    });
    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "loan.returned",
      targetType: "loan",
      targetId: loan._id,
    });
  },
});

export const listMine = query({
  args: {
    paginationOpts: paginationOptsValidator,
    scope: v.optional(
      v.union(v.literal("borrowing"), v.literal("lending"), v.literal("all")),
    ),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const scope = args.scope ?? "all";

    if (scope === "borrowing") {
      const page = await ctx.db
        .query("loans")
        .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
        .order("desc")
        .paginate(args.paginationOpts);
      const hydrated = [];
      for (const loan of page.page) {
        hydrated.push(await hydrateLoan(ctx, loan, user._id));
      }
      return { ...page, page: hydrated };
    }

    const page = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);

    if (scope === "lending") {
      const hydrated = [];
      for (const loan of page.page) {
        hydrated.push(await hydrateLoan(ctx, loan, user._id));
      }
      return { ...page, page: hydrated };
    }

    const borrowed = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .collect();
    const lent = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .collect();
    const merged = [...borrowed, ...lent]
      .filter(
        (loan, index, all) =>
          all.findIndex((item) => item._id === loan._id) === index,
      )
      .sort((a, b) => b.createdAt - a.createdAt);
    const hydrated = [];
    for (const loan of merged) {
      hydrated.push(await hydrateLoan(ctx, loan, user._id));
    }
    return {
      page: hydrated,
      isDone: true,
      continueCursor: "",
    };
  },
});

export const getAuthorized = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get(args.loanId);
    if (!loan) return null;
    if (
      loan.borrowerId !== user._id &&
      loan.lenderId !== user._id &&
      !hasAdminRole(user)
    ) {
      fail("You cannot view this loan.");
    }
    return await hydrateLoan(ctx, loan, user._id);
  },
});
