import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  displayNameFromIdentity,
  getCurrentUser,
  getIdentity,
  hasAdminRole,
  isAdminClerkUser,
  requireUser,
} from "./lib/auth";
import { recordAudit } from "./lib/audit";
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
      // The deployment allowlist is the single source of truth for admin, so a
      // removed ID is demoted here as well as being refused in requireAdmin.
      const nextRole = isAdminClerkUser(identity.subject) ? "admin" : "user";
      if (existing.role !== nextRole) {
        await recordAudit(ctx, {
          actor: { kind: "system" },
          action: "role.changed",
          targetType: "user",
          targetId: existing._id,
          detail: `${existing.role}->${nextRole}`,
        });
      }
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

    const role = isAdminClerkUser(identity.subject) ? "admin" : "user";
    const userId = await ctx.db.insert("users", {
      clerkUserId: identity.subject,
      email,
      displayName,
      role,
      isTrustedLender: false,
      createdAt: now,
      updatedAt: now,
    });
    if (role === "admin") {
      await recordAudit(ctx, {
        actor: { kind: "system" },
        action: "role.changed",
        targetType: "user",
        targetId: userId,
        detail: "user->admin",
      });
    }
    return userId;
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
      role: hasAdminRole(user) ? ("admin" as const) : ("user" as const),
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
            role: hasAdminRole(user) ? ("admin" as const) : ("user" as const),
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
