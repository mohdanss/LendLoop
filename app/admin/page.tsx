"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { PageHeader } from "@/components/ui/page-header";
import { ClipboardText, Handshake, Lightning, ShieldCheck, Wrench } from "@phosphor-icons/react";
import { RecordTile } from "@/components/ui/record-card";

export default function AdminHomePage() {
  const stats = useQuery(api.admin.stats);
  const me = useQuery(api.users.me);

  if (stats === undefined || me === undefined) return <PageSkeleton />;
  if (me?.role !== "admin") {
    return <p>Administrator access is required.</p>;
  }

  const cards = [
    ["Total users", stats.totalUsers],
    ["Total tools", stats.totalTools],
    ["Total loans", stats.totalLoans],
    ["Active loans", stats.activeLoans],
    ["Overdue loans", stats.overdueLoans],
    ["Trusted lenders", stats.trustedLenders],
  ] as const;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Admin" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div key={label} className="card stat-card">
            <div className="stat-top"><span>{label}</span></div>
            <p className="stat"><span className="v">{value}</span></p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["/admin/loans", "All loans", "Every loan across the neighborhood", Handshake],
          ["/admin/tools", "Tool listings", "Review and remove listings", Wrench],
          ["/admin/lenders", "Trusted lenders", "Grant or revoke the trusted badge", ShieldCheck],
          ["/admin/automation", "Automation status", "Notification delivery and retries", Lightning],
          ["/admin/audit", "Audit log", "Who did what, and workflow failures", ClipboardText],
        ].map(([href, title, copy, Icon]) => {
          const I = Icon as typeof Wrench;
          return (
            <Link key={href as string} href={href as string} className="card hover stat-card">
              <RecordTile icon={I} />
              <div>
                <p className="font-display font-medium text-text-strong">{title as string}</p>
                <p className="mt-1 text-[13px] leading-5 text-text-muted">{copy as string}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
