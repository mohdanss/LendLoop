"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { Lock } from "@phosphor-icons/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PublicShell } from "@/components/layout/public-shell";
import { useAppConfig } from "@/components/providers";
import { CategoryIcon } from "@/components/tools/category-icon";
import { buttonClass } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DetailSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function LockedTool() {
  const params = useParams<{ toolId: string }>();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const tool = useQuery(api.tools.getPublic, {
    toolId: params.toolId as Id<"tools">,
  });

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace(`/dashboard/tools/${params.toolId}`);
    }
  }, [isLoaded, isSignedIn, params.toolId, router]);

  if (!isLoaded || tool === undefined || isSignedIn) {
    return <DetailSkeleton />;
  }

  if (tool === null) {
    return (
      <EmptyState
        title="This tool is not listed"
        description="It may have been removed. Browse the other tools neighbors are sharing."
        actionHref="/browse"
        actionLabel="Back to browse"
      />
    );
  }

  return (
    <div className="card mx-auto max-w-xl p-8">
      <div className="flex items-center gap-4">
        <CategoryIcon category={tool.category} large />
        <div>
          <p className="eyebrow">{tool.category}</p>
          <h1 className="page-title mt-1">{tool.name}</h1>
        </div>
      </div>
      <div className="mt-6 flex gap-3 lock-banner">
        <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
        <div>
          <p className="font-display text-[16px] text-text-strong">
            Sign in to explore this tool
          </p>
          <p className="mt-1 text-sm leading-6 text-text-muted">
            Condition, description, availability, and the request form stay
            private until you sign in. Owner contact details are never public.
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={`/sign-in?redirect_url=${encodeURIComponent(`/dashboard/tools/${tool._id}`)}`}
          className={buttonClass()}
        >
          Sign in to request
        </Link>
        <Link href="/browse" className={buttonClass("secondary")}>
          Back to browse
        </Link>
      </div>
    </div>
  );
}

export default function PublicToolPage() {
  const { convexConfigured, clerkConfigured } = useAppConfig();
  return (
    <PublicShell>
      <div className="container py-12">
        {!convexConfigured ? (
          <EmptyState
            title="Listings need Convex"
            description="Connect a Convex deployment to load this tool."
          />
        ) : clerkConfigured ? (
          <LockedTool />
        ) : (
          <EmptyState
            title="Sign in needs Clerk"
            description="Add Clerk keys to open listing details."
            actionHref="/sign-in"
            actionLabel="Sign in"
          />
        )}
      </div>
    </PublicShell>
  );
}
