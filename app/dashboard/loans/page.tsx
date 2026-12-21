"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { LoanAutomation } from "@/components/automation/activity-list";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatIsoDate, formatTimestamp } from "@/lib/domain/dates";
import { PageHeader } from "@/components/ui/page-header";
import { ArrowCounterClockwise, CalendarBlank, Handshake } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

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
      <PageHeader
        eyebrow="Borrowing & lending"
        title="Loans"
        lead="Approval creates a scheduled loan. Pickup makes it active. The lender marks it returned."
      />
      <div>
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
                <RecordCard
                  key={loan._id}
                  leading={<RecordTile icon={Handshake} tone={loan.displayStatus === "overdue" ? "violet" : "cyan"} />}
                  title={loan.toolName}
                  subtitle={`${loan.borrowerName} borrowed from ${loan.lenderName}`}
                  status={loan.displayStatus}
                  facts={[
                    {
                      icon: CalendarBlank,
                      text: `${formatIsoDate(loan.startDate)} – ${formatIsoDate(loan.endDate)}`,
                      mono: true,
                    },
                    ...(loan.returnedAt
                      ? [{ icon: ArrowCounterClockwise, text: `Returned ${formatTimestamp(loan.returnedAt)}` }]
                      : []),
                  ]}
                  actions={
                    isLender && (loan.status === "scheduled" || loan.status === "active") ? (
                      <>
                        <Button size="sm" onClick={() => setReturnId(loan._id)}>
                          Mark returned
                        </Button>
                        {loan.status === "scheduled" ? (
                          <Button
                            variant="tertiary"
                            size="sm"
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
                      </>
                    ) : undefined
                  }
                >
                  <LoanAutomation loanId={loan._id} />
                </RecordCard>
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
