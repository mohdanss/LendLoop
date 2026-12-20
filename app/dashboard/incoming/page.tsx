"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { RequestAutomation } from "@/components/automation/activity-list";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatIsoDate } from "@/lib/domain/dates";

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
      <h1 className="font-display text-4xl">Incoming requests</h1>
      <div className="mt-8">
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
              <article
                key={request._id}
                className="rounded-[16px] border border-line bg-paper-raised p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl">{request.toolName}</h2>
                    <p className="text-sm text-ink-soft">
                      {request.borrowerName} asked for{" "}
                      {formatIsoDate(request.startDate)} –{" "}
                      {formatIsoDate(request.endDate)}
                    </p>
                  </div>
                  <StatusBadge status={request.status} />
                </div>
                {request.status === "pending" ? (
                  <div className="mt-4 flex gap-2">
                    <Button
                      onClick={() =>
                        setAction({ id: request._id, type: "approve" })
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setAction({ id: request._id, type: "decline" })
                      }
                    >
                      Decline
                    </Button>
                  </div>
                ) : null}
                <div className="mt-4 border-t border-line pt-4">
                  <RequestAutomation requestId={request._id} />
                </div>
              </article>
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
