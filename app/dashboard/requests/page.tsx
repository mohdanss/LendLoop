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
import { formatIsoDate, formatTimestamp } from "@/lib/domain/dates";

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
      <h1 className="font-display text-4xl">My requests</h1>
      <div className="mt-8">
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
              <article
                key={request._id}
                className="rounded-[16px] border border-line bg-paper-raised p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl">{request.toolName}</h2>
                    <p className="text-sm text-ink-soft">
                      {formatIsoDate(request.startDate)} –{" "}
                      {formatIsoDate(request.endDate)}
                    </p>
                    <p className="text-sm text-ink-soft">
                      Updated {formatTimestamp(request.updatedAt)}
                    </p>
                  </div>
                  <StatusBadge status={request.loanStatus ?? request.status} />
                </div>
                {request.status === "pending" ? (
                  <div className="mt-4">
                    <Button
                      variant="secondary"
                      onClick={() => setPendingId(request._id)}
                    >
                      Cancel request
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
