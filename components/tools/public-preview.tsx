"use client";

import { useQuery } from "convex/react";
import { ArrowRight } from "@phosphor-icons/react";
import Link from "next/link";
import { ToolCard } from "@/components/tools/tool-card";
import { api } from "@/convex/_generated/api";
import { useAppConfig } from "@/components/providers";
import { ToolGridSkeleton } from "@/components/ui/skeleton";

function LivePreview() {
  const tools = useQuery(api.tools.listPublicPreview);
  if (tools === undefined) return <ToolGridSkeleton count={3} />;
  if (tools.length === 0) {
    return (
      <div className="card card-b text-center">
        <p className="font-display text-lg font-medium text-text-strong">The shed is empty — for now</p>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-text-muted">
          Once neighbors start lending, their tools will appear here by name and
          category only.
        </p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <ToolCard
          key={tool._id}
          href={`/browse/${tool._id}`}
          name={tool.name}
          category={tool.category}
          teaser="Sign in to see condition, availability and request dates."
          cta="View tool"
        />
      ))}
    </div>
  );
}

export function PublicToolsPreview() {
  const { convexConfigured } = useAppConfig();
  return (
    <section className="section">
      <div className="container">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Fresh in the shed</p>
          <h2 className="h-section mt-3">Available nearby</h2>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-text-muted">
            Public browsing shows the tool name and category only. Owner details
            stay private until you sign in.
          </p>
        </div>
        <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm font-bold text-link">
          See all tools
          <ArrowRight size={16} weight="bold" aria-hidden="true" />
        </Link>
      </div>
      {convexConfigured ? (
        <LivePreview />
      ) : (
        <p className="text-sm text-text-muted">
          Connect Convex to load live neighborhood listings.
        </p>
      )}
      </div>
    </section>
  );
}
