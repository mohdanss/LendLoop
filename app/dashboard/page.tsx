"use client";

import { useUser } from "@clerk/nextjs";
import {
  ArrowRight,
  ArrowUpRight,
  ClipboardText,
  Handshake,
  HandArrowDown,
  Plus,
  Tray,
  Wrench,
} from "@phosphor-icons/react";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { useAppDialogs } from "@/components/layout/app-dialogs";
import { StatusBadge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatTimestamp } from "@/lib/domain/dates";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { isAuthenticated } = useConvexAuth();
  const { openListing } = useAppDialogs();
  const { user } = useUser();
  const overview = useQuery(
    api.dashboard.overview,
    isAuthenticated ? {} : "skip",
  );
  const automation = useQuery(
    api.automationActivity.listRecentForViewer,
    isAuthenticated ? {} : "skip",
  );

  if (!isAuthenticated || overview === undefined) return <PageSkeleton />;

  const cards = [
    { label: "My listed tools", value: overview.listedTools, href: "/dashboard/listings", icon: Wrench },
    { label: "Pending requests", value: overview.pendingRequests, href: "/dashboard/requests", icon: ClipboardText },
    { label: "Incoming requests", value: overview.incomingRequests, href: "/dashboard/incoming", icon: Tray, highlight: overview.incomingRequests > 0 },
    { label: "Currently borrowed", value: overview.currentlyBorrowed, href: "/dashboard/loans", icon: HandArrowDown },
    { label: "Active loans", value: overview.activeLoans, href: "/dashboard/loans", icon: Handshake },
  ];

  const firstName = user?.firstName;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Overview"
        title={`${greeting()}${firstName ? `, ${firstName}` : ""}`}
        lead="Your listings, requests and loans at a glance."
        actions={
          <>
            <Link href="/dashboard/browse" className={buttonClass("tertiary")}>
              Browse tools
            </Link>
            <button type="button" className={buttonClass()} onClick={openListing}>
              <Plus size={16} weight="bold" aria-hidden="true" />
              List a tool
            </button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(({ label, value, href, icon: Icon, highlight }) => (
          <Link key={label} href={href} className="card hover stat-card">
            <div className="stat-top">
              <span>{label}</span>
              <span className="cat-tile" data-tone={highlight ? "cyan" : "violet"} style={{ width: 34, height: 34, borderRadius: 10 }}>
                <Icon size={18} weight="duotone" aria-hidden="true" />
              </span>
            </div>
            <p className="stat">
              <span className="v">{value}</span>
            </p>
          </Link>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="recent-activity">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="recent-activity" className="text-xl">Recent activity</h2>
            <Link href="/dashboard/loans" className="inline-flex items-center gap-1 text-sm font-bold text-link">
              All loans <ArrowRight size={14} weight="bold" aria-hidden="true" />
            </Link>
          </div>
          {overview.activity.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="List a tool or request one from a neighbor to start the loop."
              actionHref="/dashboard/browse"
              actionLabel="Browse tools"
            />
          ) : (
            <ul className="card activity">
              {overview.activity.map((item) => (
                <li key={`${item.kind}-${item.id}`} className="activity-item">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="activity-dot">
                      <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-bold text-text-strong">{item.toolName}</p>
                      <p className="text-[13px] capitalize text-text-muted">
                        {item.kind} · {formatTimestamp(item.at)}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="automation-activity">
          <h2 id="automation-activity" className="mb-4 text-xl">Automation activity</h2>
          {automation === undefined ? (
            <PageSkeleton />
          ) : automation.length === 0 ? (
            <div className="card card-b">
              <p className="font-medium text-text-strong">All quiet</p>
              <p className="mt-1 text-sm leading-6 text-text-muted">
                Notifications and reminders will show up here after they run.
              </p>
            </div>
          ) : (
            <ul className="card activity">
              {automation.map((event) => (
                <li key={event._id} className="activity-item !items-start">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-strong">{event.summary}</p>
                    <p className="mt-0.5 text-[13px] text-text-muted">
                      {formatTimestamp(event.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={event.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
