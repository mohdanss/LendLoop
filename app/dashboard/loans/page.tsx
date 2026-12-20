"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { LoanAutomation } from "@/components/automation/activity-list";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatIsoDate, formatTimestamp } from "@/lib/domain/dates";

export default function LoansPage() {
  const loans = useQuery(api.loans.listMine, {
    paginationOpts: { numItems: 50, cursor: null },
    scope: "all",
  });
  const confirmPickup = useMutation(api.loans.confirmPickup);
  const markReturned = useMutation(api.loans.markReturned);
  const [returnId, setReturnId] = useState<Id<"loans"> | null>(null);

  if (loans === undefined) return <PageSkeleton />;

  return (
    <div>
      <h1 className="font-display text-4xl">Loans</h1>
      <p className="mt-2 text-sm text-ink-soft">
        Approval creates a scheduled loan. Pickup makes it active. The lender
        marks it returned.
      </p>
      <div className="mt-8">
        {loans.page.length === 0 ? (
          <EmptyState
            title="No loans yet"
            description="Approved requests become loans here so you can track pickup and return."
            actionHref="/dashboard/browse"
            actionLabel="Browse tools"
          />
        ) : (
          <div className="space-y-4">
            {loans.page.map((loan) => {
              const isLender = loan.isLender;
              return (
                <article
                  key={loan._id}
                  className="rounded-[16px] border border-line bg-paper-raised p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl">{loan.toolName}</h2>
                      <p className="text-sm text-ink-soft">
                        {loan.borrowerName} borrowed from {loan.lenderName}
                      </p>
                      <p className="text-sm text-ink-soft">
                        {formatIsoDate(loan.startDate)} – {formatIsoDate(loan.endDate)}
                      </p>
                      {loan.returnedAt ? (
                        <p className="text-sm text-ink-soft">
                          Returned {formatTimestamp(loan.returnedAt)}
                        </p>
                      ) : null}
                    </div>
                    <StatusBadge status={loan.displayStatus} />
                  </div>
                  {isLender &&
                  (loan.status === "scheduled" || loan.status === "active") ? (
                    <div className="mt-4 flex gap-2">
                      {loan.status === "scheduled" ? (
                        <Button
                          variant="secondary"
                          onClick={async () => {
                            try {
                              await confirmPickup({ loanId: loan._id });
                              toast.success("Pickup confirmed.");
                            } catch (error) {
                              toast.error(
                                error instanceof Error
                                  ? error.message
                                  : "Could not confirm pickup.",
                              );
                            }
                          }}
                        >
                          Confirm pickup
                        </Button>
                      ) : null}
                      <Button onClick={() => setReturnId(loan._id)}>
                        Mark returned
                      </Button>
                    </div>
                  ) : null}
                  <div className="mt-4 border-t border-line pt-4">
                    <LoanAutomation loanId={loan._id} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmDialog
        open={returnId !== null}
        title="Mark this tool as returned?"
        description="This closes the loan and frees the dates for another neighbor."
        confirmLabel="Mark returned"
        onClose={() => setReturnId(null)}
        onConfirm={async () => {
          if (!returnId) return;
          try {
            await markReturned({ loanId: returnId });
            toast.success("Tool marked as returned.");
            setReturnId(null);
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not mark returned.",
            );
          }
        }}
      />
    </div>
  );
}
