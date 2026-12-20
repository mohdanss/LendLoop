"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function ListingsPage() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listMine,
    {},
    { initialNumItems: 12 },
  );
  const remove = useMutation(api.tools.remove);
  const [pendingId, setPendingId] = useState<Id<"tools"> | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl">My listings</h1>
        <Link href="/dashboard/listings/new">
          <Button>List a tool</Button>
        </Link>
      </div>
      <div className="mt-8">
        {status === "LoadingFirstPage" ? (
          <PageSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No listed tools"
            description="Share something a neighbor might need for a weekend project."
            actionHref="/dashboard/listings/new"
            actionLabel="List a tool"
          />
        ) : (
          <div className="space-y-3">
            {results.map((tool) => (
              <article
                key={tool._id}
                className="flex flex-col gap-3 rounded-[16px] border border-line bg-paper-raised p-4 md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <h2 className="font-display text-2xl">{tool.name}</h2>
                  <p className="text-sm text-ink-soft">
                    {tool.category} · {tool.condition}
                  </p>
                  <div className="mt-2">
                    <StatusBadge
                      status={tool.availableToday ? "available" : "on_loan"}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/dashboard/listings/${tool._id}/edit`}>
                    <Button variant="secondary">Edit</Button>
                  </Link>
                  <Link href="/dashboard/incoming">
                    <Button variant="ghost">Incoming requests</Button>
                  </Link>
                  <Button variant="danger" onClick={() => setPendingId(tool._id)}>
                    Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
        {status === "CanLoadMore" ? (
          <div className="mt-6">
            <Button variant="secondary" onClick={() => loadMore(12)}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
      <ConfirmDialog
        open={pendingId !== null}
        title="Delete this listing?"
        description="Neighbors will no longer see this tool. Open loans must be finished first."
        confirmLabel="Delete listing"
        danger
        pending={busy}
        onClose={() => setPendingId(null)}
        onConfirm={async () => {
          if (!pendingId) return;
          setBusy(true);
          try {
            await remove({ toolId: pendingId });
            toast.success("Listing deleted.");
            setPendingId(null);
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not delete listing.",
            );
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
