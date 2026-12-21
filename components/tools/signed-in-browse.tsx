"use client";

import { usePaginatedQuery } from "convex/react";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { ToolCard } from "@/components/tools/tool-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ToolGridSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { TOOL_CATEGORIES, type ToolCategory } from "@/lib/domain/constants";

export function SignedInBrowse() {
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

  const filtersActive = Boolean(search || category || availability !== "all");

  // Search and availability are filtered per page on the server, so a filtered
  // page can be short or empty while more matches exist. Keep loading until we
  // have a screenful or the list is exhausted.
  useEffect(() => {
    if (filtersActive && status === "CanLoadMore" && results.length < 12) {
      loadMore(12);
    }
  }, [filtersActive, status, results.length, loadMore]);

  return (
    <div>
      <div className="card card-b !p-4">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_auto]">
          <div className="search-field">
            <MagnifyingGlass size={18} aria-hidden="true" />
            <Input
              placeholder="Search by name"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search tools"
            />
          </div>
          <select
            className="select"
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
            className="select"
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
            variant="tertiary"
            disabled={!filtersActive}
            onClick={() => {
              setSearch("");
              setCategory("");
              setAvailability("all");
            }}
          >
            <X size={14} weight="bold" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>

      <div className="mt-8">
        {status === "LoadingFirstPage" ||
        (results.length === 0 && status !== "Exhausted") ? (
          <ToolGridSkeleton />
        ) : results.length === 0 ? (
          <EmptyState
            title="No tools match these filters"
            description="Try another category or clear the search."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {results.map((tool) => (
              <ToolCard
                key={tool._id}
                href={`/dashboard/tools/${tool._id}`}
                name={tool.name}
                category={tool.category}
                condition={tool.condition}
                description={tool.description}
                availableToday={tool.availableToday}
                trusted={tool.isTrustedLender}
                cta={tool.isOwnListing ? "View your listing" : "Request tool"}
              />
            ))}
          </div>
        )}
        {status === "CanLoadMore" ? (
          <div className="mt-8 text-center">
            <Button variant="tertiary" onClick={() => loadMore(12)}>
              Load more tools
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
