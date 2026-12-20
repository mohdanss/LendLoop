"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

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
      <h1 className="font-display text-4xl">Admin</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([label, value]) => (
          <div
            key={label}
            className="rounded-[16px] border border-line bg-paper-raised p-4"
          >
            <p className="text-sm text-ink-soft">{label}</p>
            <p className="mt-2 font-display text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold text-pine">
        <Link href="/admin/loans">All loans</Link>
        <Link href="/admin/tools">Tool listings</Link>
        <Link href="/admin/lenders">Trusted lenders</Link>
        <Link href="/admin/automation">Automation status</Link>
      </div>
    </div>
  );
}
