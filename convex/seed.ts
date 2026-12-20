import { internalMutation } from "./_generated/server";

const DAY = 24 * 60 * 60 * 1000;

function isoDate(offsetDays: number) {
  return new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);
}

export const reviewData = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("tools").take(1);
    if (existing.length > 0) {
      return { seeded: false, reason: "already_has_tools" };
    }

    const now = Date.now();
    const maya = await ctx.db.insert("users", {
      clerkUserId: "seed_maya_chen",
      email: "maya.chen@example.com",
      displayName: "Maya Chen",
      role: "user",
      isTrustedLender: true,
      createdAt: now,
      updatedAt: now,
    });
    const jordan = await ctx.db.insert("users", {
      clerkUserId: "seed_jordan_hale",
      email: "jordan.hale@example.com",
      displayName: "Jordan Hale",
      role: "user",
      isTrustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
    const priya = await ctx.db.insert("users", {
      clerkUserId: "seed_priya_shah",
      email: "priya.shah@example.com",
      displayName: "Priya Shah",
      role: "user",
      isTrustedLender: false,
      createdAt: now,
      updatedAt: now,
    });

    const drill = await ctx.db.insert("tools", {
      ownerId: maya,
      name: "Cordless drill",
      category: "Power tools",
      condition: "Good",
      description: "18V drill with two batteries and a mixed bit set.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
    const hose = await ctx.db.insert("tools", {
      ownerId: maya,
      name: "Garden hose reel",
      category: "Garden",
      condition: "Like new",
      description: "Wall-mounted reel with a 25 meter hose and spray nozzle.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("tools", {
      ownerId: maya,
      name: "Folding step ladder",
      category: "Hand tools",
      condition: "Good",
      description: "Six-foot aluminum ladder that fits in a hatchback.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
    const mixer = await ctx.db.insert("tools", {
      ownerId: priya,
      name: "Stand mixer",
      category: "Kitchen",
      condition: "Good",
      description: "Countertop mixer with dough hook, whisk, and paddle.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
    const tent = await ctx.db.insert("tools", {
      ownerId: jordan,
      name: "Four-person tent",
      category: "Camping",
      condition: "Fair",
      description: "Waterproof tent with rainfly, stakes, and a patched corner.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });
    await ctx.db.insert("tools", {
      ownerId: jordan,
      name: "Socket set",
      category: "Automotive",
      condition: "Good",
      description: "Metric socket set with ratchet, extensions, and a case.",
      listingStatus: "active",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("borrowRequests", {
      toolId: drill,
      borrowerId: jordan,
      lenderId: maya,
      startDate: isoDate(2),
      endDate: isoDate(4),
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    const tentRequest = await ctx.db.insert("borrowRequests", {
      toolId: tent,
      borrowerId: priya,
      lenderId: jordan,
      startDate: isoDate(6),
      endDate: isoDate(8),
      status: "approved",
      createdAt: now - DAY,
      updatedAt: now,
      respondedAt: now,
    });
    await ctx.db.insert("loans", {
      toolId: tent,
      requestId: tentRequest,
      borrowerId: priya,
      lenderId: jordan,
      startDate: isoDate(6),
      endDate: isoDate(8),
      status: "scheduled",
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const mixerRequest = await ctx.db.insert("borrowRequests", {
      toolId: mixer,
      borrowerId: maya,
      lenderId: priya,
      startDate: isoDate(-1),
      endDate: isoDate(2),
      status: "approved",
      createdAt: now - 2 * DAY,
      updatedAt: now - DAY,
      respondedAt: now - DAY,
    });
    await ctx.db.insert("loans", {
      toolId: mixer,
      requestId: mixerRequest,
      borrowerId: maya,
      lenderId: priya,
      startDate: isoDate(-1),
      endDate: isoDate(2),
      status: "active",
      approvedAt: now - DAY,
      activatedAt: now - DAY,
      createdAt: now - DAY,
      updatedAt: now,
    });

    const hoseRequest = await ctx.db.insert("borrowRequests", {
      toolId: hose,
      borrowerId: jordan,
      lenderId: maya,
      startDate: isoDate(-8),
      endDate: isoDate(-2),
      status: "approved",
      createdAt: now - 9 * DAY,
      updatedAt: now - 8 * DAY,
      respondedAt: now - 8 * DAY,
    });
    await ctx.db.insert("loans", {
      toolId: hose,
      requestId: hoseRequest,
      borrowerId: jordan,
      lenderId: maya,
      startDate: isoDate(-8),
      endDate: isoDate(-2),
      status: "active",
      approvedAt: now - 8 * DAY,
      activatedAt: now - 8 * DAY,
      createdAt: now - 8 * DAY,
      updatedAt: now,
    });

    return { seeded: true, tools: 6, requests: 4, loans: 3 };
  },
});
