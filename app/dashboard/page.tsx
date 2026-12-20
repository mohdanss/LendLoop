"use client";

import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatTimestamp } from "@/lib/domain/dates";

export default function DashboardPage() {
  const { isAuthenticated } = useConvexAuth();
  const overview = useQuery(
    api.dashboard.overview,
    isAuthenticated ? {} : "skip",
  );
  const automation = useQuery(
    api.automation.listRecentForViewer,
    isAuthenticated ? {} : "skip",
  );

  if (!isAuthenticated || overview === undefined) return <PageSkeleton />;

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
        <h1 className="page-title">Overview</h1>
        <p className="mt-2 text-sm text-text-muted">
          Your listings, requests, and loans at a glance.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(([label, value, href]) => (
          <Link
            key={label}
            href={href}
            className="card p-4"
          >
            <p className="text-sm text-text">{label}</p>
            <p className="stat mt-2"><span className="v">{value}</span></p>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="text-[18px] leading-[26px]">Recent activity</h2>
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
                className="flex items-center justify-between card px-4 py-3"
              >
                <div>
                  <p className="font-semibold">{item.toolName}</p>
                  <p className="text-sm text-text-muted">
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
        <h2 className="text-[18px] leading-[26px]">Automation activity</h2>
        {automation === undefined ? (
          <PageSkeleton />
        ) : automation.length === 0 ? (
          <p className="mt-3 text-sm text-text-muted">
            Notifications and reminders will show up here after they run.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {automation.map((event) => (
              <li
                key={event._id}
                className="card px-4 py-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{event.summary}</p>
                  <StatusBadge status={event.status} />
                </div>
                <p className="mt-1 text-sm text-text-muted">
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
