import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./errors";

export async function removeListing(ctx: MutationCtx, tool: Doc<"tools">) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", tool._id))
    .collect();
  if (
    loans.some((loan) => loan.status === "scheduled" || loan.status === "active")
  ) {
    fail("Return or complete open loans before removing this listing.");
  }

  const pending = await ctx.db
    .query("borrowRequests")
    .withIndex("by_tool_and_status", (q) =>
      q.eq("toolId", tool._id).eq("status", "pending"),
    )
    .collect();
  const now = Date.now();
  for (const request of pending) {
    await ctx.db.patch(request._id, {
      status: "cancelled",
      updatedAt: now,
      respondedAt: now,
    });
  }

  await ctx.db.patch(tool._id, {
    listingStatus: "removed",
    updatedAt: now,
  });
}
