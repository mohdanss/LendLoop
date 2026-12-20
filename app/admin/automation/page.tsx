"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatTimestamp } from "@/lib/domain/dates";

export default function AdminAutomationPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.automation.adminList,
    {},
    { initialNumItems: 20 },
  );
  const retry = useMutation(api.automation.retryFailed);

  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <h1 className="font-display text-4xl">Automation status</h1>
      <div className="mt-6 space-y-3">
        {results.map((event) => (
          <article
            key={event._id}
            className="rounded-[16px] border border-line bg-paper-raised p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{event.summary}</p>
                <p className="text-sm text-ink-soft">
                  {event.eventType} · {formatTimestamp(event.createdAt)}
                </p>
              </div>
              <StatusBadge status={event.status} />
            </div>
            {event.status === "failed" ? (
              <div className="mt-3">
                <Button
                  variant="secondary"
                  onClick={async () => {
                    try {
                      await retry({
                        automationEventId: event._id as Id<"automationEvents">,
                      });
                      toast.success("Retry scheduled.");
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Could not retry event.",
                      );
                    }
                  }}
                >
                  Retry
                </Button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
      {status === "CanLoadMore" ? (
        <div className="mt-6">
          <Button variant="secondary" onClick={() => loadMore(20)}>
            Load more
          </Button>
        </div>
      ) : null}
    </div>
  );
}
