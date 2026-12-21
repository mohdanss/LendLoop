import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { hasAdminRole } from "./auth";

export type AuditAction =
  | "role.changed"
  | "listing.removed"
  | "lender.trust_granted"
  | "lender.trust_revoked"
  | "request.approved"
  | "request.declined"
  | "loan.picked_up"
  | "loan.returned"
  | "automation.retry_requested"
  | "automation.workflow_failed"
  | "reminder.failed"
  | "retention.purged";

type Actor =
  | { kind: "user"; user: Doc<"users"> }
  | { kind: "system" }
  | { kind: "integration" };

/**
 * Appends an audit entry. Only ever pass identifiers and short fixed strings in
 * `detail`: the log intentionally holds no names, emails or free text.
 */
export async function recordAudit(
  ctx: MutationCtx,
  args: {
    actor: Actor;
    action: AuditAction;
    targetType: string;
    targetId?: string;
    detail?: string;
  },
) {
  const actorType =
    args.actor.kind === "user"
      ? hasAdminRole(args.actor.user)
        ? "admin"
        : "user"
      : args.actor.kind;
  await ctx.db.insert("auditLogs", {
    actorId: args.actor.kind === "user" ? args.actor.user._id : undefined,
    actorType,
    action: args.action,
    targetType: args.targetType,
    targetId: args.targetId,
    detail: args.detail?.slice(0, 200),
    createdAt: Date.now(),
  });
}
