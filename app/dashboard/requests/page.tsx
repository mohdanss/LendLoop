"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { RequestAutomation } from "@/components/automation/activity-list";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatIsoDate, formatTimestamp } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { CalendarBlank, ClipboardText } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

export default function MyRequestsPage() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.requests.listMine,
    {},
    { initialNumItems: 12 },
  );
  const cancel = useMutation(api.requests.cancel);
  const [pendingId, setPendingId] = useState<Id<"borrowRequests"> | null>(null);

  return (
    <div>
      <PageHeader eyebrow="Borrowing" title="My requests" lead="Requests you have sent to neighbors, and where each one stands." />
      <div>
        {status === "LoadingFirstPage" ? (
          <PageSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No borrow requests"
            description="Find a tool and send a request for the dates you need."
            actionHref="/dashboard/browse"
            actionLabel="Browse tools"
          />
        ) : (
          <div className="space-y-4">
            {results.map((request) => (
              <RecordCard
                key={request._id}
                leading={<RecordTile icon={ClipboardText} />}
                title={request.toolName}
                subtitle={`Updated ${formatTimestamp(request.updatedAt)}`}
                status={request.loanStatus ?? request.status}
                facts={[
                  {
                    icon: CalendarBlank,
                    text: `${formatIsoDate(request.startDate)} – ${formatIsoDate(request.endDate)}`,
                    mono: true,
                  },
                ]}
                actions={
                  request.status === "pending" ? (
                    <Button variant="tertiary" size="sm" onClick={() => setPendingId(request._id)}>
                      Cancel request
                    </Button>
                  ) : undefined
                }
              >
                <RequestAutomation requestId={request._id} />
              </RecordCard>
            ))}
          </div>
        )}
        {status === "CanLoadMore" ? (
          <div className="mt-6">
            <Button variant="secondary" onClick={() => loadMore(12)}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
      <ConfirmDialog
        open={pendingId !== null}
        title="Cancel this request?"
        description="The lender will be notified and the request will close."
        confirmLabel="Cancel request"
        danger
        onClose={() => setPendingId(null)}
        onConfirm={async () => {
          if (!pendingId) return;
          try {
            await cancel({ requestId: pendingId });
            toast.success("Request cancelled.");
            setPendingId(null);
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not cancel request.",
            );
          }
        }}
      />
    </div>
  );
}
