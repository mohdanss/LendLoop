import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { rangesOverlap, utcToday } from "../../lib/domain/dates";

export type DateRange = { startDate: string; endDate: string };

const BLOCKING_LOAN_STATUSES = ["scheduled", "active"] as const;

export async function blockingLoansForTool(
  ctx: QueryCtx,
  toolId: Id<"tools">,
): Promise<Doc<"loans">[]> {
  const loans: Doc<"loans">[] = [];
  for (const status of BLOCKING_LOAN_STATUSES) {
    const page = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", toolId).eq("status", status),
      )
      .collect();
    loans.push(...page);
  }
  return loans;
}

export async function reservedRangesForTool(
  ctx: QueryCtx,
  toolId: Id<"tools">,
): Promise<DateRange[]> {
  const loans = await blockingLoansForTool(ctx, toolId);
  return loans.map((loan) => ({
    startDate: loan.startDate,
    endDate: loan.endDate,
  }));
}

export function rangeConflicts(
  startDate: string,
  endDate: string,
  reserved: DateRange[],
): boolean {
  return reserved.some((range) =>
    rangesOverlap(startDate, endDate, range.startDate, range.endDate),
  );
}

export async function isToolAvailableOn(
  ctx: QueryCtx,
  toolId: Id<"tools">,
  date: string = utcToday(),
): Promise<boolean> {
  const reserved = await reservedRangesForTool(ctx, toolId);
  return !rangeConflicts(date, date, reserved);
}

export async function isRangeAvailable(
  ctx: QueryCtx,
  toolId: Id<"tools">,
  startDate: string,
  endDate: string,
): Promise<boolean> {
  const reserved = await reservedRangesForTool(ctx, toolId);
  return !rangeConflicts(startDate, endDate, reserved);
}
