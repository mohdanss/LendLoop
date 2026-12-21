"use client";

import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { PageHeader } from "@/components/ui/page-header";
import { User } from "@phosphor-icons/react";
import { RecordCard, RecordTile } from "@/components/ui/record-card";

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
      <PageHeader eyebrow="Admin" title="Trusted lenders" />
      <div className="space-y-3">
        {results.map((user) => (
          <RecordCard
            key={user._id}
            leading={<RecordTile icon={User} tone={user.isTrustedLender ? "cyan" : "violet"} />}
            title={user.displayName}
            subtitle={user.email}
            status={user.isTrustedLender ? "trusted" : undefined}
            actions={
              <Button
                variant={user.isTrustedLender ? "tertiary" : "secondary"}
                size="sm"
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
    </div>
  );
}
