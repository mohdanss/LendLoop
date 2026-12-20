"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

export default function AdminLendersPage() {
  const me = useQuery(api.users.me);
  const { results, status, loadMore } = usePaginatedQuery(
    api.admin.listUsers,
    {},
    { initialNumItems: 20 },
  );
  const setTrusted = useMutation(api.admin.setTrustedLender);

  if (me === undefined || status === "LoadingFirstPage") return <PageSkeleton />;
  if (me?.role !== "admin") return <p>Administrator access is required.</p>;

  return (
    <div>
      <h1 className="font-display text-4xl">Trusted lenders</h1>
      <div className="mt-6 space-y-3">
        {results.map((user) => (
          <article
            key={user._id}
            className="flex items-center justify-between rounded-[16px] border border-line bg-paper-raised p-4"
          >
            <div>
              <h2 className="font-semibold">{user.displayName}</h2>
              <p className="text-sm text-ink-soft">{user.email}</p>
              {user.isTrustedLender ? (
                <div className="mt-2">
                  <StatusBadge status="trusted" />
                </div>
              ) : null}
            </div>
            <Button
              variant="secondary"
              onClick={async () => {
                try {
                  await setTrusted({
                    userId: user._id,
                    isTrustedLender: !user.isTrustedLender,
                  });
                  toast.success(
                    user.isTrustedLender
                      ? "Trusted lender removed."
                      : "Marked as trusted lender.",
                  );
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Could not update lender.",
                  );
                }
              }}
            >
              {user.isTrustedLender ? "Remove trust" : "Mark trusted"}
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
    </div>
  );
}
