"use client";

import { useAuth } from "@clerk/nextjs";
import { Lock } from "@phosphor-icons/react";
import { useConvexAuth, usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";
import { useAppConfig } from "@/components/providers";
import { SignedInBrowse } from "@/components/tools/signed-in-browse";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ToolGridSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

function PublicBrowse() {
  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.listPublic,
    {},
    { initialNumItems: 12 },
  );

  if (status === "LoadingFirstPage") return <ToolGridSkeleton />;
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
          <Link
            key={tool._id}
            href={`/browse/${tool._id}`}
            className="card hover block p-5 no-underline hover:no-underline"
          >
            <p className="text-xs font-semibold text-brand-700">{tool.category}</p>
            <h2 className="mt-2 text-[18px] leading-[26px]">{tool.name}</h2>
            <p className="mt-3 text-sm text-text-muted">
              Sign in to view details and request this tool.
            </p>
          </Link>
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

function BrowseContent() {
  const { clerkConfigured, convexConfigured } = useAppConfig();
  const { isLoaded, isSignedIn } = useAuth();
  const { isLoading, isAuthenticated } = useConvexAuth();

  if (!convexConfigured) {
    return (
      <EmptyState
        title="Listings need Convex"
        description="Connect a Convex deployment to load live public tools."
      />
    );
  }

  if (clerkConfigured && (!isLoaded || (isSignedIn && isLoading))) {
    return <ToolGridSkeleton />;
  }

  if (clerkConfigured && isSignedIn) {
    if (!isAuthenticated) {
      return (
        <EmptyState
          title="Signed in, but listings are locked"
          description="Clerk has a session, but Convex did not accept it. Open this app on localhost so the browser can keep the Clerk session cookie, then refresh."
          actionHref="/dashboard/browse"
          actionLabel="Open signed-in browse"
        />
      );
    }
    return (
      <>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-text-muted">
          You are signed in. Open a tool to see details and request dates.
        </p>
        <div className="mt-8">
          <SignedInBrowse />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="lock-banner mt-5">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        <div>
          <p className="font-display text-[16px] text-text-strong">
            Sign in to explore these tools
          </p>
          <p className="mt-1 text-sm leading-6 text-text-muted">
            Anyone can see the names. Sign in to open a listing, check dates, and
            send a borrow request.
          </p>
          <div className="mt-3">
            <Link href="/sign-in">
              <Button>Sign in to continue</Button>
            </Link>
          </div>
        </div>
      </div>
      <div className="mt-8">
        <PublicBrowse />
      </div>
    </>
  );
}

export default function BrowsePage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-[1100px] px-4 py-12">
        <h1 className="page-title">Browse tools</h1>
        <BrowseGate />
      </main>
    </PublicShell>
  );
}

function BrowseGate() {
  const { clerkConfigured } = useAppConfig();
  if (!clerkConfigured) {
    return <SignedOutBrowseWithoutClerk />;
  }
  return <BrowseContent />;
}

function SignedOutBrowseWithoutClerk() {
  const { convexConfigured } = useAppConfig();
  return (
    <>
      <div className="lock-banner mt-5">
        <p className="font-display text-[16px] text-text-strong">
          Sign in to explore these tools
        </p>
      </div>
      <div className="mt-8">
        {convexConfigured ? (
          <PublicBrowse />
        ) : (
          <EmptyState
            title="Listings need Convex"
            description="Connect a Convex deployment to load live public tools."
          />
        )}
      </div>
    </>
  );
}
