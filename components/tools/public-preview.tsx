"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useAppConfig } from "@/components/providers";
import { ToolGridSkeleton } from "@/components/ui/skeleton";

function LivePreview() {
  const tools = useQuery(api.tools.listPublicPreview);
  if (tools === undefined) return <ToolGridSkeleton count={3} />;
  if (tools.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        No tools are listed yet. After neighbors start lending, their tools will
        appear here by name and category only.
      </p>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <Link
          key={tool._id}
          href={`/browse/${tool._id}`}
          className="card hover block p-4 no-underline hover:no-underline"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            {tool.category}
          </p>
          <h3 className="mt-2 font-display text-xl text-text-strong">{tool.name}</h3>
        </Link>
      ))}
    </div>
  );
}

export function PublicToolsPreview() {
  const { convexConfigured } = useAppConfig();
  return (
    <section className="mx-auto max-w-[1100px] px-4 py-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[22px] leading-[30px]">Available nearby</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-text-muted">
            Public browsing shows the tool name and category only. Owner details
            stay private.
          </p>
        </div>
        <Link href="/browse" className="text-sm font-semibold text-link">
          See all tools
        </Link>
      </div>
      {convexConfigured ? (
        <LivePreview />
      ) : (
        <p className="text-sm text-text-muted">
          Connect Convex to load live neighborhood listings.
        </p>
      )}
    </section>
  );
}
