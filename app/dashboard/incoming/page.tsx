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
import { formatIsoDate } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { CalendarBlank, Check, Tray, User } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

export default function IncomingRequestsPage() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.requests.listIncoming,
    {},
    { initialNumItems: 12 },
  );
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  const [action, setAction] = useState<{
    id: Id<"borrowRequests">;
    type: "approve" | "decline";
  } | null>(null);

  return (
    <div>
      <PageHeader eyebrow="Lending" title="Incoming requests" lead="Neighbors asking to borrow your tools. Approve or decline each one." />
      <div>
        {status === "LoadingFirstPage" ? (
          <PageSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No incoming requests"
            description="When a neighbor asks to borrow one of your tools, it will show up here."
            actionHref="/dashboard/listings"
            actionLabel="View my listings"
          />
        ) : (
          <div className="space-y-4">
            {results.map((request) => (
              <RecordCard
                key={request._id}
                leading={<RecordTile icon={Tray} tone="cyan" />}
                title={request.toolName}
                subtitle={`${request.borrowerName} wants to borrow this`}
                status={request.status}
                facts={[
                  { icon: User, text: request.borrowerName },
                  {
                    icon: CalendarBlank,
                    text: `${formatIsoDate(request.startDate)} – ${formatIsoDate(request.endDate)}`,
                    mono: true,
                  },
                ]}
                actions={
                  request.status === "pending" ? (
                    <>
                      <Button size="sm" onClick={() => setAction({ id: request._id, type: "approve" })}>
                        <Check size={14} weight="bold" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button variant="tertiary" size="sm" onClick={() => setAction({ id: request._id, type: "decline" })}>
                        Decline
                      </Button>
                    </>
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
        open={action !== null}
        title={action?.type === "approve" ? "Approve this request?" : "Decline this request?"}
        description={
          action?.type === "approve"
            ? "Approval creates a scheduled loan. The tool is not marked borrowed until pickup or the start date."
            : "The borrower will be notified that this request was declined."
        }
        confirmLabel={action?.type === "approve" ? "Approve request" : "Decline request"}
        onClose={() => setAction(null)}
        onConfirm={async () => {
          if (!action) return;
          try {
            if (action.type === "approve") {
              await approve({ requestId: action.id });
              toast.success("Request approved. A scheduled loan was created.");
            } else {
              await decline({ requestId: action.id });
              toast.success("Request declined.");
            }
            setAction(null);
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not update request.",
            );
          }
        }}
      />
    </div>
  );
}
