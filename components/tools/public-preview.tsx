"use client";

import { useQuery } from "convex/react";
import Link from "next/link";
import { api } from "@/convex/_generated/api";
import { useAppConfig } from "@/components/providers";
import { PageSkeleton } from "@/components/ui/skeleton";

function LivePreview() {
  const tools = useQuery(api.tools.listPublicPreview);
  if (tools === undefined) return <PageSkeleton />;
  if (tools.length === 0) {
    return (
      <p className="text-sm text-ink-soft">
        No tools are listed yet. After neighbors start lending, their tools will
        appear here by name and category only.
      </p>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <article
          key={tool._id}
          className="rounded-[16px] border border-line bg-paper-raised p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-copper">
            {tool.category}
          </p>
          <h3 className="mt-2 font-display text-xl">{tool.name}</h3>
        </article>
      ))}
    </div>
  );
}

export function PublicToolsPreview() {
  const { convexConfigured } = useAppConfig();
  return (
    <section className="mx-auto max-w-6xl px-4 py-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl">Available nearby</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">
            Public browsing shows the tool name and category only. Owner details
            stay private.
          </p>
        </div>
        <Link href="/browse" className="text-sm font-semibold text-pine">
          See all tools
        </Link>
      </div>
      {convexConfigured ? (
        <LivePreview />
      ) : (
        <p className="text-sm text-ink-soft">
          Connect Convex to load live neighborhood listings.
        </p>
      )}
    </section>
  );
}
