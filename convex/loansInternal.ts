import { utcToday } from "../lib/domain/dates";
import { internalMutation } from "./_generated/server";

export const activateDueLoans = internalMutation({
  args: {},
  handler: async (ctx) => {
    const today = utcToday();
    const scheduled = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "scheduled"))
      .collect();
    const now = Date.now();
    for (const loan of scheduled) {
      if (loan.startDate <= today) {
        await ctx.db.patch(loan._id, {
          status: "active",
          activatedAt: now,
          updatedAt: now,
        });
      }
    }
  },
});
