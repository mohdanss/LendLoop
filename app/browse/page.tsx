"use client";

import { useAuth } from "@clerk/nextjs";
import { Lock } from "@phosphor-icons/react";
import { useConvexAuth, usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { PublicShell } from "@/components/layout/public-shell";
import { useAppConfig } from "@/components/providers";
import { SignedInBrowse } from "@/components/tools/signed-in-browse";
import { ToolCard } from "@/components/tools/tool-card";
import { buttonClass } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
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
          <ToolCard
            key={tool._id}
            href={`/browse/${tool._id}`}
            name={tool.name}
            category={tool.category}
            teaser="Sign in to view details and request this tool."
            cta="View tool"
          />
        ))}
      </div>
      {status === "CanLoadMore" ? (
        <div className="mt-8 text-center">
          <button type="button" className={buttonClass("tertiary")} onClick={() => loadMore(12)}>
            Load more tools
          </button>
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
        <div className="mt-8">
          <SignedInBrowse />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="lock-banner items-center">
        <span className="cat-tile" data-tone="violet">
          <Lock size={22} weight="duotone" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[16px] font-medium text-text-strong">
            Sign in to explore these tools
          </p>
          <p className="mt-0.5 text-sm leading-6 text-text-muted">
            Anyone can see the names. Sign in to open a listing, check dates, and
            send a borrow request.
          </p>
        </div>
        <Link href="/sign-in" className={buttonClass()}>
          Sign in to continue
        </Link>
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
      <div className="container py-12 md:py-16">
        <PageHeader
          eyebrow="Neighborhood shed"
          title="Browse tools"
          lead="Everything your neighbors are happy to lend, from drills to tents."
        />
        <BrowseGate />
      </div>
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
      <div className="lock-banner">
        <p className="font-display text-[16px] font-medium text-text-strong">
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
