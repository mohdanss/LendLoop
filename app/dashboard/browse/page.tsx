"use client";

import { usePaginatedQuery } from "convex/react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { TOOL_CATEGORIES, type ToolCategory } from "@/lib/domain/constants";

export default function DashboardBrowsePage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<ToolCategory | "">("");
  const [availability, setAvailability] = useState<"all" | "available" | "on_loan">(
    "all",
  );

  const { results, status, loadMore } = usePaginatedQuery(
    api.tools.browse,
    {
      search: search || undefined,
      category: category || undefined,
      availability,
    },
    { initialNumItems: 12 },
  );

  return (
    <div>
      <h1 className="font-display text-4xl">Browse tools</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-4">
        <Input
          placeholder="Search by name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search tools"
        />
        <select
          className="h-11 rounded-[8px] border border-line bg-paper-raised px-3 text-sm"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as ToolCategory | "")
          }
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {TOOL_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          className="h-11 rounded-[8px] border border-line bg-paper-raised px-3 text-sm"
          value={availability}
          onChange={(event) =>
            setAvailability(event.target.value as typeof availability)
          }
          aria-label="Filter by availability"
        >
          <option value="all">Any availability</option>
          <option value="available">Available today</option>
          <option value="on_loan">On loan today</option>
        </select>
        <Button
          variant="secondary"
          onClick={() => {
            setSearch("");
            setCategory("");
            setAvailability("all");
          }}
        >
          Reset filters
        </Button>
      </div>

      <div className="mt-8">
        {status === "LoadingFirstPage" ? (
          <PageSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No tools match these filters"
            description="Try another category or clear the search."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.map((tool) => (
              <article
                key={tool._id}
                className="rounded-[16px] border border-line bg-paper-raised p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-copper">
                      {tool.category}
                    </p>
                    <h2 className="mt-1 font-display text-2xl">{tool.name}</h2>
                  </div>
                  <StatusBadge
                    status={tool.availableToday ? "available" : "on_loan"}
                  />
                </div>
                <p className="mt-2 text-sm text-ink-soft">{tool.condition}</p>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-ink-soft">
                  {tool.description}
                </p>
                {tool.isTrustedLender ? (
                  <div className="mt-3">
                    <StatusBadge status="trusted" />
                  </div>
                ) : null}
                <div className="mt-4">
                  <Link href={`/dashboard/tools/${tool._id}`}>
                    <Button variant={tool.isOwnListing ? "secondary" : "primary"}>
                      {tool.isOwnListing ? "View your listing" : "Request tool"}
                    </Button>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
        {status === "CanLoadMore" ? (
          <div className="mt-6">
            <Button variant="secondary" onClick={() => loadMore(12)}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
