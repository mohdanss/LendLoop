"use client";

import { usePaginatedQuery, useQuery } from "convex/react";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { formatIsoDate } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { CalendarBlank, Handshake } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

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
      <PageHeader eyebrow="Admin" title="All loans" />
      <div className="space-y-3">
        {results.map((loan) => (
          <RecordCard
            key={loan._id}
            leading={<RecordTile icon={Handshake} tone="cyan" />}
            title={loan.toolName}
            subtitle={`${loan.borrowerName} from ${loan.lenderName}`}
            status={loan.overdue ? "overdue" : loan.status}
            facts={[
              {
                icon: CalendarBlank,
                text: `${formatIsoDate(loan.startDate)} – ${formatIsoDate(loan.endDate)}`,
                mono: true,
              },
            ]}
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
