"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatTimestamp } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { Clock, Lightning } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

export default function AdminAutomationPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.automationActivity.adminList,
    {},
    { initialNumItems: 20 },
  );
  const retry = useMutation(api.automationActivity.retryFailed);

  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Automation status" />
      <div className="space-y-3">
        {results.map((event) => (
          <RecordCard
            key={event._id}
            leading={<RecordTile icon={Lightning} tone={event.status === "failed" ? "violet" : "blue"} />}
            title={event.summary}
            subtitle={event.eventType.replaceAll("_", " ")}
            status={event.status}
            facts={[{ icon: Clock, text: formatTimestamp(event.createdAt) }]}
            actions={
              event.status === "failed" ? (
                <Button
                  variant="secondary"
                  size="sm"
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
                  Retry delivery
                </Button>
              ) : undefined
            }
          />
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
