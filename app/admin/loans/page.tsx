"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatIsoDate } from "@/lib/domain/dates";

export default function AdminLoansPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.admin.listLoans,
    {},
    { initialNumItems: 20 },
  );
  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <h1 className="page-title">All loans</h1>
      <div className="mt-6 space-y-3">
        {results.map((loan) => (
          <article
            key={loan._id}
            className="card p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">{loan.toolName}</h2>
                <p className="text-sm text-text-muted">
                  {loan.borrowerName} from {loan.lenderName}
                </p>
                <p className="text-sm text-text-muted">
                  {formatIsoDate(loan.startDate)} – {formatIsoDate(loan.endDate)}
                </p>
              </div>
              <StatusBadge status={loan.overdue ? "overdue" : loan.status} />
            </div>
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
