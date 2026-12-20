"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/dialog";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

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
      <h1 className="font-display text-4xl">Tool listings</h1>
      <div className="mt-6 space-y-3">
        {results.map((tool) => (
          <article
            key={tool._id}
            className="flex items-center justify-between rounded-[16px] border border-line bg-paper-raised p-4"
          >
            <div>
              <h2 className="font-semibold">{tool.name}</h2>
              <p className="text-sm text-ink-soft">
                {tool.category} · {tool.ownerDisplayName}
              </p>
            </div>
            <Button variant="danger" onClick={() => setPendingId(tool._id)}>
              Remove
            </Button>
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
