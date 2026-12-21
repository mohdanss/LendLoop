import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import {
  MAX_BOOKING_ADVANCE_DAYS,
  MAX_PENDING_REQUESTS_PER_USER,
} from "../lib/domain/constants";
import { addUtcDays, isValidBorrowRange, utcToday } from "../lib/domain/dates";
import { borrowRequestSchema } from "../lib/validation/request";
import { mutation, query } from "./_generated/server";
import { isRangeAvailable } from "./lib/availability";
import { recordAudit } from "./lib/audit";
import { hasAdminRole, requireUser } from "./lib/auth";
import { enforceRateLimit } from "./lib/rateLimit";
import { assertFound, fail } from "./lib/errors";
import { enqueueAutomationEvent } from "./lib/outbox";

export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, args) => {
    const borrower = await requireUser(ctx);
    const parsed = borrowRequestSchema.safeParse(args);
    if (!parsed.success) {
      fail(parsed.error.issues[0]?.message ?? "Choose valid dates.");
    }
    if (parsed.data.startDate < utcToday()) {
      fail("Choose a start date that is today or later.");
    }
    if (parsed.data.startDate > addUtcDays(utcToday(), MAX_BOOKING_ADVANCE_DAYS)) {
      fail("Requests can be made at most a year in advance.");
    }

    const tool = assertFound(await ctx.db.get(args.toolId), "Tool not found.");
    if (tool.listingStatus !== "active") {
      fail("This tool is no longer listed.");
    }
    if (tool.ownerId === borrower._id) {
      fail("You cannot borrow your own tool.");
    }

    const available = await isRangeAvailable(
      ctx,
      tool._id,
      parsed.data.startDate,
      parsed.data.endDate,
    );
    if (!available) {
      fail("Those dates overlap an approved loan. Choose another range.");
    }

    const existing = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower_and_status", (q) =>
        q.eq("borrowerId", borrower._id).eq("status", "pending"),
      )
      .collect();
    if (existing.length >= MAX_PENDING_REQUESTS_PER_USER) {
      fail("You have too many pending requests. Wait for replies or cancel some.");
    }
    const duplicate = existing.find(
      (request) =>
        request.toolId === tool._id &&
        parsed.data.startDate <= request.endDate &&
        request.startDate <= parsed.data.endDate,
    );
    if (duplicate) {
      fail("You already have a pending request for overlapping dates.");
    }

    await enforceRateLimit(ctx, borrower._id, "request.create");

    const now = Date.now();
    const requestId = await ctx.db.insert("borrowRequests", {
      toolId: tool._id,
      borrowerId: borrower._id,
      lenderId: tool.ownerId,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    await enqueueAutomationEvent(ctx, {
      eventType: "request.created",
      recipientId: tool.ownerId,
      requestId,
    });

    return requestId;
  },
});

export const cancel = mutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = assertFound(
      await ctx.db.get(args.requestId),
      "Request not found.",
    );
    if (request.borrowerId !== user._id) {
      fail("You can only cancel your own requests.");
    }
    if (request.status !== "pending") {
      fail("Only pending requests can be cancelled.");
    }
    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "cancelled",
      updatedAt: now,
      respondedAt: now,
    });
    await enqueueAutomationEvent(ctx, {
      eventType: "request.cancelled",
      recipientId: request.lenderId,
      requestId: request._id,
    });
  },
});

export const approve = mutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = assertFound(
      await ctx.db.get(args.requestId),
      "Request not found.",
    );
    if (request.lenderId !== user._id) {
      fail("Only the tool owner can approve this request.");
    }
    if (request.status !== "pending") {
      fail("Only pending requests can be approved.");
    }
    if (!isValidBorrowRange(request.startDate, request.endDate)) {
      fail("This request has invalid dates.");
    }
    const available = await isRangeAvailable(
      ctx,
      request.toolId,
      request.startDate,
      request.endDate,
    );
    if (!available) {
      fail("Those dates now overlap another approved loan.");
    }

    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "approved",
      updatedAt: now,
      respondedAt: now,
    });

    const loanId = await ctx.db.insert("loans", {
      toolId: request.toolId,
      requestId: request._id,
      borrowerId: request.borrowerId,
      lenderId: request.lenderId,
      startDate: request.startDate,
      endDate: request.endDate,
      status: "scheduled",
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const competing = await ctx.db
      .query("borrowRequests")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", request.toolId).eq("status", "pending"),
      )
      .collect();
    for (const other of competing) {
      if (other._id === request._id) continue;
      if (
        request.startDate <= other.endDate &&
        other.startDate <= request.endDate
      ) {
        await ctx.db.patch(other._id, {
          status: "declined",
          updatedAt: now,
          respondedAt: now,
        });
        await enqueueAutomationEvent(ctx, {
          eventType: "request.declined",
          recipientId: other.borrowerId,
          requestId: other._id,
        });
      }
    }

    await enqueueAutomationEvent(ctx, {
      eventType: "request.approved",
      recipientId: request.borrowerId,
      requestId: request._id,
      loanId,
    });

    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "request.approved",
      targetType: "request",
      targetId: request._id,
    });

    return loanId;
  },
});

export const decline = mutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = assertFound(
      await ctx.db.get(args.requestId),
      "Request not found.",
    );
    if (request.lenderId !== user._id) {
      fail("Only the tool owner can decline this request.");
    }
    if (request.status !== "pending") {
      fail("Only pending requests can be declined.");
    }
    const now = Date.now();
    await ctx.db.patch(request._id, {
      status: "declined",
      updatedAt: now,
      respondedAt: now,
    });
    await enqueueAutomationEvent(ctx, {
      eventType: "request.declined",
      recipientId: request.borrowerId,
      requestId: request._id,
    });
    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "request.declined",
      targetType: "request",
      targetId: request._id,
    });
  },
});

async function hydrateRequest(
  ctx: Parameters<typeof requireUser>[0],
  request: {
    _id: import("./_generated/dataModel").Id<"borrowRequests">;
    toolId: import("./_generated/dataModel").Id<"tools">;
    borrowerId: import("./_generated/dataModel").Id<"users">;
    lenderId: import("./_generated/dataModel").Id<"users">;
    startDate: string;
    endDate: string;
    status: string;
    createdAt: number;
    updatedAt: number;
    respondedAt?: number;
  },
) {
  const tool = await ctx.db.get(request.toolId);
  const borrower = await ctx.db.get(request.borrowerId);
  const lender = await ctx.db.get(request.lenderId);
  const loan = await ctx.db
    .query("loans")
    .withIndex("by_request", (q) => q.eq("requestId", request._id))
    .unique();
  return {
    _id: request._id,
    toolId: request.toolId,
    toolName: tool?.name ?? "Removed tool",
    category: tool?.category ?? "Other",
    startDate: request.startDate,
    endDate: request.endDate,
    status: request.status,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
    respondedAt: request.respondedAt,
    borrowerName: borrower?.displayName ?? "Neighbor",
    lenderName: lender?.displayName ?? "Neighbor",
    loanId: loan?._id,
    loanStatus: loan?.status,
  };
}

export const listMine = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const page = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);
    const hydrated = [];
    for (const request of page.page) {
      hydrated.push(await hydrateRequest(ctx, request));
    }
    return { ...page, page: hydrated };
  },
});

export const listIncoming = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const page = await ctx.db
      .query("borrowRequests")
      .withIndex("by_lender", (q) => q.eq("lenderId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);
    const hydrated = [];
    for (const request of page.page) {
      hydrated.push(await hydrateRequest(ctx, request));
    }
    return { ...page, page: hydrated };
  },
});

export const getAuthorized = query({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(args.requestId);
    if (!request) return null;
    if (
      request.borrowerId !== user._id &&
      request.lenderId !== user._id &&
      !hasAdminRole(user)
    ) {
      fail("You cannot view this request.");
    }
    return await hydrateRequest(ctx, request);
  },
});
