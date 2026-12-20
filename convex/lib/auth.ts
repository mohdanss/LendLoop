import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { fail } from "./errors";

type Ctx = QueryCtx | MutationCtx;

export async function getIdentity(ctx: Ctx) {
  return await ctx.auth.getUserIdentity();
}

export async function getCurrentUser(ctx: Ctx): Promise<Doc<"users"> | null> {
  const identity = await getIdentity(ctx);
  if (!identity) {
    return null;
  }
  return await ctx.db
    .query("users")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
}

export async function requireUser(ctx: Ctx): Promise<Doc<"users">> {
  const identity = await getIdentity(ctx);
  if (!identity) {
    fail("Sign in to continue.");
  }
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
  if (!user) {
    fail("Your account is still being set up. Refresh and try again.");
  }
  return user;
}

export async function requireAdmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    fail("Administrator access is required.");
  }
  return user;
}

export function requireOwner(
  user: Doc<"users">,
  ownerId: Id<"users">,
  message = "You can only manage your own listings.",
) {
  if (user._id !== ownerId && user.role !== "admin") {
    fail(message);
  }
}

export function isAdminClerkUser(clerkUserId: string): boolean {
  const raw = process.env.ADMIN_CLERK_USER_IDS ?? "";
  return raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .includes(clerkUserId);
}

export function displayNameFromIdentity(identity: {
  name?: string;
  givenName?: string;
  familyName?: string;
  nickname?: string;
  email?: string;
}): string {
  if (identity.name?.trim()) return identity.name.trim();
  const combined = [identity.givenName, identity.familyName]
    .filter(Boolean)
    .join(" ")
    .trim();
  if (combined) return combined;
  if (identity.nickname?.trim()) return identity.nickname.trim();
  if (identity.email) return identity.email.split("@")[0] ?? "Neighbor";
  return "Neighbor";
}
