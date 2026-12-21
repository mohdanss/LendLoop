import { paginationOptsValidator } from "convex/server";
import { v } from "convex/values";
import { listingSchema } from "../lib/validation/listing";
import { utcToday } from "../lib/domain/dates";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  isToolAvailableOn,
  reservedRangesForTool,
} from "./lib/availability";
import { MAX_ACTIVE_LISTINGS_PER_USER } from "../lib/domain/constants";
import { recordAudit } from "./lib/audit";
import { requireOwner, requireUser } from "./lib/auth";
import { enforceRateLimit } from "./lib/rateLimit";
import { assertFound, fail } from "./lib/errors";
import { removeListing } from "./lib/removeListing";

const categoryValidator = v.optional(
  v.union(
    v.literal("Power tools"),
    v.literal("Garden"),
    v.literal("Kitchen"),
    v.literal("Camping"),
    v.literal("Hand tools"),
    v.literal("Automotive"),
    v.literal("Other"),
  ),
);

async function ownerPublicBits(
  ctx: { db: { get: (id: Doc<"users">["_id"]) => Promise<Doc<"users"> | null> } },
  ownerId: Doc<"tools">["ownerId"],
) {
  const owner = await ctx.db.get(ownerId);
  return {
    ownerDisplayName: owner?.displayName ?? "Neighbor",
    isTrustedLender: owner?.isTrustedLender ?? false,
  };
}

export const listPublic = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const page = await ctx.db
      .query("tools")
      .withIndex("by_listingStatus", (q) => q.eq("listingStatus", "active"))
      .order("desc")
      .paginate(args.paginationOpts);

    return {
      ...page,
      page: page.page.map((tool) => ({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
      })),
    };
  },
});

export const getPublic = query({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.listingStatus !== "active") {
      return null;
    }
    return {
      _id: tool._id,
      name: tool.name,
      category: tool.category,
    };
  },
});

export const listPublicPreview = query({
  args: {},
  handler: async (ctx) => {
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_listingStatus", (q) => q.eq("listingStatus", "active"))
      .order("desc")
      .take(6);
    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
    }));
  },
});

export const browse = query({
  args: {
    paginationOpts: paginationOptsValidator,
    category: categoryValidator,
    search: v.optional(v.string()),
    availability: v.optional(
      v.union(v.literal("all"), v.literal("available"), v.literal("on_loan")),
    ),
  },
  handler: async (ctx, args) => {
    await requireUser(ctx);
    const listingQuery = args.category
      ? ctx.db
          .query("tools")
          .withIndex("by_listingStatus_and_category", (q) =>
            q.eq("listingStatus", "active").eq("category", args.category!),
          )
      : ctx.db
          .query("tools")
          .withIndex("by_listingStatus", (q) => q.eq("listingStatus", "active"));

    const page = await listingQuery.order("desc").paginate(args.paginationOpts);
    const search = args.search?.trim().toLowerCase() ?? "";
    const today = utcToday();

    const enriched = [];
    for (const tool of page.page) {
      if (search && !tool.name.toLowerCase().includes(search)) {
        continue;
      }
      const availableToday = await isToolAvailableOn(ctx, tool._id, today);
      if (args.availability === "available" && !availableToday) continue;
      if (args.availability === "on_loan" && availableToday) continue;
      const owner = await ownerPublicBits(ctx, tool.ownerId);
      enriched.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        availableToday,
        isOwnListing: false,
        ...owner,
      });
    }

    const viewer = await requireUser(ctx);
    const ownerById = new Map(page.page.map((tool) => [tool._id, tool.ownerId]));
    return {
      ...page,
      page: enriched.map((tool) => ({
        ...tool,
        isOwnListing: ownerById.get(tool._id) === viewer._id,
      })),
    };
  },
});

export const getAuthenticated = query({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const viewer = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool || tool.listingStatus !== "active") {
      return null;
    }
    const owner = await ownerPublicBits(ctx, tool.ownerId);
    const reserved = await reservedRangesForTool(ctx, tool._id);
    const availableToday = await isToolAvailableOn(ctx, tool._id);
    return {
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      availableToday,
      reservedRanges: reserved,
      isOwnListing: tool.ownerId === viewer._id,
      ...owner,
    };
  },
});

export const listMine = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const page = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .paginate(args.paginationOpts);

    const results = [];
    for (const tool of page.page) {
      if (tool.listingStatus !== "active") continue;
      results.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        availableToday: await isToolAvailableOn(ctx, tool._id),
        updatedAt: tool.updatedAt,
      });
    }
    return { ...page, page: results };
  },
});

export const getMine = query({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = assertFound(await ctx.db.get(args.toolId), "Listing not found.");
    requireOwner(user, tool.ownerId);
    return {
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      listingStatus: tool.listingStatus,
      availableToday: await isToolAvailableOn(ctx, tool._id),
    };
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const parsed = listingSchema.safeParse(args);
    if (!parsed.success) {
      fail(parsed.error.issues[0]?.message ?? "Check the listing details.");
    }
    const activeListings = await ctx.db
      .query("tools")
      .withIndex("by_owner_and_listingStatus", (q) =>
        q.eq("ownerId", user._id).eq("listingStatus", "active"),
      )
      .take(MAX_ACTIVE_LISTINGS_PER_USER);
    if (activeListings.length >= MAX_ACTIVE_LISTINGS_PER_USER) {
      fail(`You can have at most ${MAX_ACTIVE_LISTINGS_PER_USER} active listings.`);
    }
    await enforceRateLimit(ctx, user._id, "listing.write");
    const now = Date.now();
    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name: parsed.data.name,
      category: parsed.data.category,
      condition: parsed.data.condition,
      description: parsed.data.description,
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = assertFound(await ctx.db.get(args.toolId), "Listing not found.");
    if (tool.ownerId !== user._id) {
      fail("You can only edit your own listings.");
    }
    if (tool.listingStatus !== "active") {
      fail("This listing is no longer available to edit.");
    }
    const parsed = listingSchema.safeParse(args);
    if (!parsed.success) {
      fail(parsed.error.issues[0]?.message ?? "Check the listing details.");
    }
    await enforceRateLimit(ctx, user._id, "listing.write");
    await ctx.db.patch(tool._id, {
      name: parsed.data.name,
      category: parsed.data.category,
      condition: parsed.data.condition,
      description: parsed.data.description,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = assertFound(await ctx.db.get(args.toolId), "Listing not found.");
    if (tool.ownerId !== user._id) {
      fail("You can only delete your own listings.");
    }
    await removeListing(ctx, tool);
    await recordAudit(ctx, {
      actor: { kind: "user", user },
      action: "listing.removed",
      targetType: "tool",
      targetId: tool._id,
      detail: "by owner",
    });
  },
});
