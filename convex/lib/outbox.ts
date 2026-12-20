import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { createEventId } from "./ids";

export async function enqueueAutomationEvent(
  ctx: MutationCtx,
  args: {
    eventType: string;
    recipientId: Id<"users">;
    requestId?: Id<"borrowRequests">;
    loanId?: Id<"loans">;
  },
) {
  const eventId = createEventId();
  const now = Date.now();
  const id = await ctx.db.insert("automationEvents", {
    eventId,
    requestId: args.requestId,
    loanId: args.loanId,
    eventType: args.eventType,
    status: "pending",
    recipientId: args.recipientId,
    attemptCount: 0,
    createdAt: now,
  });
  await ctx.scheduler.runAfter(0, internal.automation.dispatchEvent, {
    automationEventId: id,
  });
  return eventId;
}
