import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { isOverdueLoan, utcToday } from "../lib/domain/dates";
import { mutation, query } from "./_generated/server";
import { recordAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { assertFound } from "./lib/errors";
import { removeListing } from "./lib/removeListing";

export const stats = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_listingStatus", (q) => q.eq("listingStatus", "active"))
      .collect();
    const loans = await ctx.db.query("loans").collect();
    const today = utcToday();
    return {
      totalUsers: users.length,
      totalTools: tools.length,
      totalLoans: loans.length,
      activeLoans: loans.filter((loan) => loan.status === "active").length,
      overdueLoans: loans.filter((loan) =>
        isOverdueLoan(loan.status, loan.endDate, today),
      ).length,
      trustedLenders: users.filter((user) => user.isTrustedLender).length,
    };
  },
});

export const listLoans = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db.query("loans").order("desc").paginate(args.paginationOpts);
    const hydrated = [];
    for (const loan of page.page) {
      const tool = await ctx.db.get(loan.toolId);
      const borrower = await ctx.db.get(loan.borrowerId);
      const lender = await ctx.db.get(loan.lenderId);
      hydrated.push({
        _id: loan._id,
        toolName: tool?.name ?? "Removed tool",
        borrowerName: borrower?.displayName ?? "Neighbor",
        lenderName: lender?.displayName ?? "Neighbor",
        startDate: loan.startDate,
        endDate: loan.endDate,
        status: loan.status,
        overdue: isOverdueLoan(loan.status, loan.endDate),
        returnedAt: loan.returnedAt,
      });
    }
    return { ...page, page: hydrated };
  },
});

export const listTools = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db
      .query("tools")
      .withIndex("by_listingStatus", (q) => q.eq("listingStatus", "active"))
      .order("desc")
      .paginate(args.paginationOpts);
    const hydrated = [];
    for (const tool of page.page) {
      const owner = await ctx.db.get(tool.ownerId);
      hydrated.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        ownerDisplayName: owner?.displayName ?? "Neighbor",
        ownerId: tool.ownerId,
      });
    }
    return { ...page, page: hydrated };
  },
});

export const listUsers = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db.query("users").order("desc").paginate(args.paginationOpts);
    return {
      ...page,
      page: page.page.map((user) => ({
        _id: user._id,
        displayName: user.displayName,
        email: user.email,
        role: user.role,
        isTrustedLender: user.isTrustedLender,
      })),
    };
  },
});

export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const tool = assertFound(await ctx.db.get(args.toolId), "Listing not found.");
    await removeListing(ctx, tool);
    await recordAudit(ctx, {
      actor: { kind: "user", user: admin },
      action: "listing.removed",
      targetType: "tool",
      targetId: tool._id,
      detail: "by admin",
    });
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    isTrustedLender: v.boolean(),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const user = assertFound(await ctx.db.get(args.userId), "User not found.");
    if (user.isTrustedLender === args.isTrustedLender) return;
    await ctx.db.patch(user._id, {
      isTrustedLender: args.isTrustedLender,
      updatedAt: Date.now(),
    });
    await recordAudit(ctx, {
      actor: { kind: "user", user: admin },
      action: args.isTrustedLender
        ? "lender.trust_granted"
        : "lender.trust_revoked",
      targetType: "user",
      targetId: user._id,
    });
  },
});

export const listAuditLogs = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const page = await ctx.db
      .query("auditLogs")
      .withIndex("by_createdAt")
      .order("desc")
      .paginate(args.paginationOpts);
    return {
      ...page,
      page: page.page.map((entry) => ({
        _id: entry._id,
        action: entry.action,
        actorType: entry.actorType,
        actorId: entry.actorId,
        targetType: entry.targetType,
        targetId: entry.targetId,
        detail: entry.detail,
        createdAt: entry.createdAt,
      })),
    };
  },
});
