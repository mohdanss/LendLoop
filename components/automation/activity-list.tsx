"use client";

import { BellSimple } from "@phosphor-icons/react";
import { useQuery } from "convex/react";
import { StatusBadge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatRelativeTime, formatTimestamp } from "@/lib/domain/dates";

export function RequestAutomation({
  requestId,
}: {
  requestId: Id<"borrowRequests">;
}) {
  const events = useQuery(api.automationActivity.listForRequest, { requestId });
  return <ActivityPanel events={events} />;
}

export function LoanAutomation({ loanId }: { loanId: Id<"loans"> }) {
  const events = useQuery(api.automationActivity.listForLoan, { loanId });
  return <ActivityPanel events={events} />;
}

function ActivityPanel({
  events,
}: {
  events: Parameters<typeof ActivityList>[0]["events"];
}) {
  const count = events?.length;
  return (
    <details className="record-details">
      <summary>
        <BellSimple size={16} aria-hidden="true" />
        Notification history{count ? ` (${count})` : ""}
      </summary>
      <div>
        <ActivityList events={events} />
      </div>
    </details>
  );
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
            <time
              className="block text-text-muted"
              dateTime={new Date(event.createdAt).toISOString()}
              title={formatTimestamp(event.createdAt)}
            >
              {formatRelativeTime(event.createdAt)}
            </time>
          </span>
          <StatusBadge status={event.status} />
        </li>
      ))}
    </ul>
  );
}
