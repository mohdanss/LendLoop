"use client";

import { useQuery } from "convex/react";
import { StatusBadge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatTimestamp } from "@/lib/domain/dates";

export function RequestAutomation({
  requestId,
}: {
  requestId: Id<"borrowRequests">;
}) {
  const events = useQuery(api.automation.listForRequest, { requestId });
  return <ActivityList events={events} />;
}

export function LoanAutomation({ loanId }: { loanId: Id<"loans"> }) {
  const events = useQuery(api.automation.listForLoan, { loanId });
  return <ActivityList events={events} />;
}

function ActivityList({
  events,
}: {
  events:
    | Array<{
        _id: string;
        summary: string;
        status: string;
        createdAt: number;
      }>
    | undefined;
}) {
  if (events === undefined) {
    return <p className="text-sm text-text-muted">Loading automation activity...</p>;
  }
  if (events.length === 0) {
    return <p className="text-sm text-text-muted">No automation history yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {events.map((event) => (
        <li key={event._id} className="flex items-center justify-between gap-3 text-sm">
          <span>
            {event.summary}
            <span className="block text-text-muted">
              {formatTimestamp(event.createdAt)}
            </span>
          </span>
          <StatusBadge status={event.status} />
        </li>
      ))}
    </ul>
  );
}
