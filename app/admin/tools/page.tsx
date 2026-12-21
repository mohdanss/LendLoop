"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { PageHeader } from "@/components/ui/page-header";
import { Trash, User } from "@phosphor-icons/react";
import { CategoryIcon } from "@/components/tools/category-icon";
import { RecordCard } from "@/components/ui/record-card";

export default function AdminToolsPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.admin.listTools,
    {},
    { initialNumItems: 20 },
  );
  const removeTool = useMutation(api.admin.removeTool);
  const [pendingId, setPendingId] = useState<Id<"tools"> | null>(null);

  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Tool listings" />
      <div className="space-y-3">
        {results.map((tool) => (
          <RecordCard
            key={tool._id}
            leading={<CategoryIcon category={tool.category} large />}
            title={tool.name}
            subtitle={tool.category}
            facts={[{ icon: User, text: tool.ownerDisplayName }]}
            danger={
              <Button variant="danger-ghost" size="sm" onClick={() => setPendingId(tool._id)}>
                <Trash size={14} aria-hidden="true" />
                Remove
              </Button>
            }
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
      <ConfirmDialog
        open={pendingId !== null}
        title="Remove this listing?"
        description="The listing will be hidden from neighbors. Open loans must be finished first."
        confirmLabel="Remove listing"
        danger
        onClose={() => setPendingId(null)}
        onConfirm={async () => {
          if (!pendingId) return;
          try {
            await removeTool({ toolId: pendingId });
            toast.success("Listing removed.");
            setPendingId(null);
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not remove listing.",
            );
          }
        }}
      />
    </div>
  );
}
