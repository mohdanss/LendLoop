import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { RATE_LIMITS, type RateLimitedAction } from "../../lib/domain/constants";
import { fail } from "./errors";

/**
 * Fixed-window per-user limiter. Convex mutations are serializable, so the
 * read-then-write below cannot be raced into exceeding the limit.
 */
export async function enforceRateLimit(
  ctx: MutationCtx,
  userId: Id<"users">,
  action: RateLimitedAction,
) {
  const { limit, windowMs } = RATE_LIMITS[action];
  const key = `${action}:${userId}`;
  const now = Date.now();
  const existing = await ctx.db
    .query("rateLimits")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (!existing || now - existing.windowStart >= windowMs) {
    if (existing) {
      await ctx.db.patch(existing._id, { windowStart: now, count: 1 });
    } else {
      await ctx.db.insert("rateLimits", { key, windowStart: now, count: 1 });
    }
    return;
  }
  if (existing.count >= limit) {
    fail("You are doing that too often. Please try again later.");
  }
  await ctx.db.patch(existing._id, { count: existing.count + 1 });
}
