import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { isOverdueLoan, utcToday } from "../lib/domain/dates";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { assertFound, fail } from "./lib/errors";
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
    await requireAdmin(ctx);
    const tool = assertFound(await ctx.db.get(args.toolId), "Listing not found.");
    await removeListing(ctx, tool);
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    isTrustedLender: v.boolean(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = assertFound(await ctx.db.get(args.userId), "User not found.");
    if (user.role === "admin" && args.isTrustedLender === false) {
      // Admins may also lend; trusted flag is independent of role.
    }
    await ctx.db.patch(user._id, {
      isTrustedLender: args.isTrustedLender,
      updatedAt: Date.now(),
    });
  },
});

export const assertNotSelfPromote = mutation({
  args: { role: v.string() },
  handler: async (ctx) => {
    await requireAdmin(ctx);
    fail("Roles cannot be changed from the client.");
  },
});
