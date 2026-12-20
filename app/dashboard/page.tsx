"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatTimestamp } from "@/lib/domain/dates";

export default function DashboardPage() {
  const overview = useQuery(api.dashboard.overview);
  const automation = useQuery(api.automation.listRecentForViewer);

  if (overview === undefined) return <PageSkeleton />;

  const cards = [
    ["My listed tools", overview.listedTools, "/dashboard/listings"],
    ["Pending requests", overview.pendingRequests, "/dashboard/requests"],
    ["Incoming requests", overview.incomingRequests, "/dashboard/incoming"],
    ["Currently borrowed", overview.currentlyBorrowed, "/dashboard/loans"],
    ["Active loans", overview.activeLoans, "/dashboard/loans"],
  ] as const;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl">Overview</h1>
        <p className="mt-2 text-sm text-ink-soft">
          Your listings, requests, and loans at a glance.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="rounded-[16px] border border-line bg-paper-raised p-4"
          >
            <p className="text-sm text-ink-soft">{label}</p>
            <p className="mt-2 font-display text-3xl">{value}</p>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="font-display text-2xl">Recent activity</h2>
        {overview.activity.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No activity yet"
              description="List a tool or request one from a neighbor to start the loop."
              actionHref="/dashboard/browse"
              actionLabel="Browse tools"
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {overview.activity.map((item) => (
              <li
                key={`${item.kind}-${item.id}`}
                className="flex items-center justify-between rounded-[16px] border border-line bg-paper-raised px-4 py-3"
              >
                <div>
                  <p className="font-semibold">{item.toolName}</p>
                  <p className="text-sm text-ink-soft">
                    {item.kind} · {formatTimestamp(item.at)}
                  </p>
                </div>
                <StatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-display text-2xl">Automation activity</h2>
        {automation === undefined ? (
          <PageSkeleton />
        ) : automation.length === 0 ? (
          <p className="mt-3 text-sm text-ink-soft">
            Notifications and reminders will show up here after they run.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {automation.map((event) => (
              <li
                key={event._id}
                className="rounded-[16px] border border-line bg-paper-raised px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{event.summary}</p>
                  <StatusBadge status={event.status} />
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {formatTimestamp(event.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
