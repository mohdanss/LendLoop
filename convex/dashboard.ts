import { isOverdueLoan, utcToday } from "../lib/domain/dates";
import { query } from "./_generated/server";
import { requireUser } from "./lib/auth";

export const overview = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const listings = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .collect();
    const activeListings = listings.filter(
      (tool) => tool.listingStatus === "active",
    );
    const myRequests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .collect();
    const incoming = await ctx.db
      .query("borrowRequests")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .collect();
    const borrowed = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .collect();
    const lent = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .collect();
    const today = utcToday();

    const recent = [
      ...myRequests.map((request) => ({
        kind: "request" as const,
        id: request._id,
        at: request.updatedAt,
        status: request.status,
        toolId: request.toolId,
      })),
      ...incoming.map((request) => ({
        kind: "incoming" as const,
        id: request._id,
        at: request.updatedAt,
        status: request.status,
        toolId: request.toolId,
      })),
      ...borrowed.concat(lent).map((loan) => ({
        kind: "loan" as const,
        id: loan._id,
        at: loan.updatedAt,
        status: isOverdueLoan(loan.status, loan.endDate, today)
          ? "overdue"
          : loan.status,
        toolId: loan.toolId,
      })),
    ]
      .sort((a, b) => b.at - a.at)
      .slice(0, 8);

    const activity = [];
    for (const item of recent) {
      const tool = await ctx.db.get(item.toolId);
      activity.push({
        ...item,
        toolName: tool?.name ?? "Removed tool",
      });
    }

    return {
      listedTools: activeListings.length,
      pendingRequests: myRequests.filter((request) => request.status === "pending")
        .length,
      incomingRequests: incoming.filter((request) => request.status === "pending")
        .length,
      currentlyBorrowed: borrowed.filter(
        (loan) => loan.status === "scheduled" || loan.status === "active",
      ).length,
      activeLoans: lent.filter(
        (loan) => loan.status === "scheduled" || loan.status === "active",
      ).length,
      overdueLoans: borrowed
        .concat(lent)
        .filter((loan) => isOverdueLoan(loan.status, loan.endDate, today)).length,
      activity,
    };
  },
});
