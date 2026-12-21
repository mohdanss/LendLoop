"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatTimestamp } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { Clock, ClipboardText } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

const ACTION_LABELS: Record<string, string> = {
  "role.changed": "Role changed",
  "listing.removed": "Listing removed",
  "lender.trust_granted": "Trusted lender granted",
  "lender.trust_revoked": "Trusted lender revoked",
  "request.approved": "Request approved",
  "request.declined": "Request declined",
  "loan.picked_up": "Pickup confirmed",
  "loan.returned": "Loan marked returned",
  "automation.retry_requested": "Automation retry requested",
  "automation.workflow_failed": "n8n workflow failed",
  "reminder.failed": "Reminder delivery failed",
  "retention.purged": "Expired data purged",
};

export default function AdminAuditPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.admin.listAuditLogs,
    {},
    { initialNumItems: 25 },
  );

  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Audit log" />
      <p className="mb-4 max-w-prose text-[13px] leading-5 text-text-muted">
        Privileged and state-changing actions. Entries hold identifiers only,
        never names or email addresses.
      </p>
      <div className="space-y-3">
        {results.map((entry) => (
          <RecordCard
            key={entry._id}
            leading={<RecordTile icon={ClipboardText} tone="blue" />}
            title={ACTION_LABELS[entry.action] ?? entry.action}
            subtitle={[
              `by ${entry.actorType}`,
              entry.targetType,
              entry.detail,
            ]
              .filter(Boolean)
              .join(" · ")}
            facts={[{ icon: Clock, text: formatTimestamp(entry.createdAt) }]}
          />
        ))}
        {results.length === 0 ? (
          <p className="text-text-muted">No audit entries yet.</p>
        ) : null}
      </div>
      {status === "CanLoadMore" ? (
        <div className="mt-6">
          <Button variant="secondary" onClick={() => loadMore(25)}>
            Load more
          </Button>
        </div>
      ) : null}
    </div>
  );
}
