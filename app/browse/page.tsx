"use client";

import { usePaginatedQuery } from "convex/react";
import { PublicShell } from "@/components/layout/public-shell";
import { useAppConfig } from "@/components/providers";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import Link from "next/link";
import { Button } from "@/components/ui/button";

function LiveBrowse() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listPublic,
    {},
    { initialNumItems: 12 },
  );

  if (status === "LoadingFirstPage") return <PageSkeleton />;
  if (results.length === 0) {
    return (
      <EmptyState
        title="No tools listed yet"
        description="When neighbors list tools, they will appear here with a name and category."
        actionHref="/sign-up"
        actionLabel="Start lending"
      />
    );
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {results.map((tool) => (
          <article
            key={tool._id}
            className="rounded-[16px] border border-line bg-paper-raised p-5"
          >
            <p className="text-xs font-semibold text-copper">{tool.category}</p>
            <h2 className="mt-2 font-display text-2xl">{tool.name}</h2>
          </article>
        ))}
      </div>
      {status === "CanLoadMore" ? (
        <div className="mt-6">
          <Button variant="secondary" onClick={() => loadMore(12)}>
            Load more
          </Button>
        </div>
      ) : null}
    </>
  );
}

export default function BrowsePage() {
  const { convexConfigured } = useAppConfig();
  return (
    <PublicShell>
      <main className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="font-display text-4xl">Browse tools</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-soft">
          Anyone can see which tools are listed. Sign in to view details and
          request a tool.
        </p>
        <div className="mt-4">
          <Link href="/sign-in" className="text-sm font-semibold text-pine">
            Sign in to request a tool
          </Link>
        </div>
        <div className="mt-8">
          {convexConfigured ? (
            <LiveBrowse />
          ) : (
            <EmptyState
              title="Listings need Convex"
              description="Connect a Convex deployment to load live public tools."
            />
          )}
        </div>
      </main>
    </PublicShell>
  );
}
