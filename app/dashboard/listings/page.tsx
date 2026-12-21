"use client";

import { useMutation, usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PencilSimple, Plus, Trash } from "@phosphor-icons/react";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { PageHeader } from "@/components/ui/page-header";
import { useAppDialogs } from "@/components/layout/app-dialogs";
import { ListingDialog, type EditableTool } from "@/components/tools/listing-dialog";
import { CategoryIcon } from "@/components/tools/category-icon";
import { RecordCard } from "@/components/ui/record-card";

export default function ListingsPage() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listMine,
    {},
    { initialNumItems: 12 },
  );
  const remove = useMutation(api.tools.remove);
  const [pendingId, setPendingId] = useState<Id<"tools"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<EditableTool | null>(null);
  const { openListing } = useAppDialogs();

  return (
    <div>
      <PageHeader
        eyebrow="Lending"
        title="My listings"
        lead="The tools you share with neighbors."
        actions={
          <button type="button" className={buttonClass()} onClick={openListing}>
            <Plus size={16} weight="bold" aria-hidden="true" />
            List a tool
          </button>
        }
      />
      <div>
        {status === "LoadingFirstPage" ? (
          <PageSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No listed tools"
            description="Share something a neighbor might need for a weekend project."
            action={
              <button type="button" className={buttonClass()} onClick={openListing}>
                <Plus size={16} weight="bold" aria-hidden="true" />
                List a tool
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {results.map((tool) => (
              <RecordCard
                key={tool._id}
                leading={<CategoryIcon category={tool.category} large />}
                title={tool.name}
                subtitle={`${tool.category} · ${tool.condition} condition`}
                status={tool.availableToday ? "available" : "on_loan"}
                actions={
                  <>
                    <Button variant="tertiary" size="sm" onClick={() => setEditing(tool)}>
                      <PencilSimple size={14} aria-hidden="true" />
                      Edit
                    </Button>
                    <Link href="/dashboard/incoming" className={buttonClass("ghost", "sm")}>
                      Incoming requests
                    </Link>
                  </>
                }
                danger={
                  <Button variant="danger-ghost" size="sm" onClick={() => setPendingId(tool._id)}>
                    <Trash size={14} aria-hidden="true" />
                    Delete
                  </Button>
                }
              />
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
      <ListingDialog open={editing !== null} tool={editing} onClose={() => setEditing(null)} />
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
