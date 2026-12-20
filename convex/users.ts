import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  displayNameFromIdentity,
  getCurrentUser,
  getIdentity,
  isAdminClerkUser,
  requireUser,
} from "./lib/auth";
import { fail } from "./lib/errors";

export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    if (!identity) {
      fail("Sign in to continue.");
    }

    const now = Date.now();
    const email = identity.email ?? "";
    const displayName = displayNameFromIdentity(identity);
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
      .unique();

    if (existing) {
      const nextRole =
        existing.role === "admin" || isAdminClerkUser(identity.subject)
          ? "admin"
          : "user";
      if (
        existing.email !== email ||
        existing.displayName !== displayName ||
        existing.role !== nextRole
      ) {
        await ctx.db.patch(existing._id, {
          email,
          displayName,
          role: nextRole,
          updatedAt: now,
        });
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkUserId: identity.subject,
      email,
      displayName,
      role: isAdminClerkUser(identity.subject) ? "admin" : "user",
      isTrustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      return null;
    }
    return {
      _id: user._id,
      displayName: user.displayName,
      email: user.email,
      role: user.role,
      isTrustedLender: user.isTrustedLender,
    };
  },
});

export const viewer = query({
  args: {},
  handler: async (ctx) => {
    const identity = await getIdentity(ctx);
    if (!identity) {
      return { signedIn: false as const, user: null };
    }
    const user = await getCurrentUser(ctx);
    return {
      signedIn: true as const,
      user: user
        ? {
            _id: user._id,
            displayName: user.displayName,
            email: user.email,
            role: user.role,
            isTrustedLender: user.isTrustedLender,
          }
        : null,
    };
  },
});

export const requireProvisioned = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return user._id;
  },
});

export const updateDisplayName = mutation({
  args: { displayName: v.string() },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const displayName = args.displayName.trim();
    if (displayName.length < 2 || displayName.length > 60) {
      fail("Display name must be between 2 and 60 characters.");
    }
    await ctx.db.patch(user._id, {
      displayName,
      updatedAt: Date.now(),
    });
  },
});
