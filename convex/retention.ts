import { RETENTION_DAYS } from "../lib/domain/constants";
import { internalMutation } from "./_generated/server";
import { recordAudit } from "./lib/audit";

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 200;

/**
 * Daily purge. Each table is trimmed by a bounded batch so one run can never
 * exceed Convex transaction limits; a backlog simply drains over several days.
 * Loans, requests and reminder records are business records and are kept.
 */
export const purgeExpired = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const cutoff = (days: number) => now - days * DAY_MS;
    const purged = { receipts: 0, rateLimits: 0, events: 0, audit: 0 };

    const receipts = await ctx.db
      .query("webhookReceipts")
      .withIndex("by_creation_time", (q) =>
        q.lt("_creationTime", cutoff(RETENTION_DAYS.webhookReceipts)),
      )
      .take(BATCH);
    for (const row of receipts) {
      await ctx.db.delete(row._id);
      purged.receipts += 1;
    }

    const limiterCutoff = cutoff(RETENTION_DAYS.rateLimits);
    const limiters = await ctx.db
      .query("rateLimits")
      .withIndex("by_creation_time", (q) => q.lt("_creationTime", limiterCutoff))
      .take(BATCH);
    for (const row of limiters) {
      // A counter is only dead once its own window has ended.
      if (row.windowStart < limiterCutoff) {
        await ctx.db.delete(row._id);
        purged.rateLimits += 1;
      }
    }

    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_createdAt", (q) =>
        q.lt("createdAt", cutoff(RETENTION_DAYS.automationEvents)),
      )
      .take(BATCH);
    for (const row of events) {
      if (row.status === "pending" || row.status === "retrying") continue;
      await ctx.db.delete(row._id);
      purged.events += 1;
    }

    const audit = await ctx.db
      .query("auditLogs")
      .withIndex("by_createdAt", (q) =>
        q.lt("createdAt", cutoff(RETENTION_DAYS.auditLogs)),
      )
      .take(BATCH);
    for (const row of audit) {
      await ctx.db.delete(row._id);
      purged.audit += 1;
    }

    const total = purged.receipts + purged.rateLimits + purged.events + purged.audit;
    if (total > 0) {
      await recordAudit(ctx, {
        actor: { kind: "system" },
        action: "retention.purged",
        targetType: "retention",
        detail: JSON.stringify(purged),
      });
    }
    return purged;
  },
});
