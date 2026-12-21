"use client";

import {
  Gear,
  MagnifyingGlass,
  Plus,
  X,
} from "@phosphor-icons/react";
import { usePaginatedQuery } from "convex/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { CategoryIcon } from "@/components/tools/category-icon";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

export type SearchPage = {
  href: string;
  label: string;
  icon: typeof Gear;
};

type Result =
  | { kind: "page"; key: string; label: string; icon: typeof Gear; href: string }
  | { kind: "action"; key: string; label: string; icon: typeof Gear; run: () => void }
  | { kind: "tool"; key: string; label: string; category: string; href: string };

/**
 * Header search: jumps to pages, runs quick actions and finds tools by name.
 * Arrow keys + Enter, Esc to close, ⌘/Ctrl+K to focus.
 */
export function GlobalSearch({
  pages,
  onListTool,
  onOpenSettings,
  mobileOpen,
  onMobileClose,
}: {
  pages: SearchPage[];
  onListTool: () => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const term = query.trim().toLowerCase();

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(term), 180);
    return () => window.clearTimeout(id);
  }, [term]);

  const { results: toolRows, status } = usePaginatedQuery(
    api.tools.browse,
    debounced.length >= 2 ? { search: debounced, availability: "all" as const } : "skip",
    { initialNumItems: 20 },
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    }
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, []);

  const groups = useMemo(() => {
    const quick: Result[] = [
      { kind: "action", key: "a-list", label: "List a tool", icon: Plus, run: onListTool },
      { kind: "action", key: "a-settings", label: "Account settings", icon: Gear, run: onOpenSettings },
    ];
    const match = (label: string) => !term || label.toLowerCase().includes(term);
    const pageResults: Result[] = pages
      .filter((page) => match(page.label))
      .map((page) => ({ kind: "page", key: page.href, label: page.label, icon: page.icon, href: page.href }));
    const actionResults = quick.filter((item) => match(item.label));
    const tools: Result[] =
      debounced.length >= 2 && debounced === term
        ? toolRows.slice(0, 5).map((tool) => ({
            kind: "tool" as const,
            key: tool._id,
            label: tool.name,
            category: tool.category,
            href: `/dashboard/tools/${tool._id}`,
          }))
        : [];
    return [
      { title: "Tools", items: tools },
      { title: "Pages", items: pageResults },
      { title: "Actions", items: actionResults },
    ].filter((group) => group.items.length > 0);
  }, [pages, term, debounced, toolRows, onListTool, onOpenSettings]);

  const flat = groups.flatMap((group) => group.items);
  const searching = debounced !== term || (debounced.length >= 2 && status === "LoadingFirstPage");

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
    onMobileClose();
  }

  function choose(item: Result | undefined) {
    if (!item) return;
    if (item.kind === "action") item.run();
    else router.push(item.href);
    close();
    (document.activeElement as HTMLElement | null)?.blur();
  }

  const activeIndex = Math.min(active, Math.max(flat.length - 1, 0));
  let index = -1;

  return (
    <div ref={root} className="search-wrap" data-open={mobileOpen}>
      <MagnifyingGlass
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--slate-400)]"
        size={16}
        aria-hidden="true"
      />
      <input
        ref={input}
        id="page-search"
        className="topbar-search"
        placeholder="Search tools, pages and actions"
        value={query}
        role="combobox"
        aria-expanded={open}
        aria-controls="search-results"
        aria-autocomplete="list"
        aria-activedescendant={open && flat[activeIndex] ? `sr-${flat[activeIndex].key}` : undefined}
        aria-label="Search tools, pages and actions"
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            setActive((value) => (flat.length ? (Math.min(value, flat.length - 1) + 1) % flat.length : 0));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((value) => (flat.length ? (Math.min(value, flat.length - 1) - 1 + flat.length) % flat.length : 0));
          } else if (event.key === "Enter") {
            event.preventDefault();
            choose(flat[activeIndex]);
          } else if (event.key === "Escape") {
            if (query) setQuery("");
            else {
              setOpen(false);
              input.current?.blur();
              onMobileClose();
            }
          }
        }}
      />
      {query ? (
        <button
          type="button"
          className="search-clear"
          aria-label="Clear search"
          onClick={() => {
            setQuery("");
            input.current?.focus();
          }}
        >
          <X size={14} weight="bold" aria-hidden="true" />
        </button>
      ) : (
        <kbd className="kbd" aria-hidden="true">⌘K</kbd>
      )}

      {open ? (
        <div id="search-results" role="listbox" className="search-panel">
          {flat.length === 0 ? (
            <p className="notify-empty">
              {searching ? "Searching…" : `No results for “${query.trim()}”`}
            </p>
          ) : (
            groups.map((group) => (
              <div key={group.title}>
                <p className="search-group">{group.title}</p>
                {group.items.map((item) => {
                  index += 1;
                  const i = index;
                  return (
                    <button
                      key={item.key}
                      id={`sr-${item.key}`}
                      type="button"
                      role="option"
                      aria-selected={i === activeIndex}
                      className={cn("search-item", i === activeIndex && "is-active")}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(item)}
                    >
                      {item.kind === "tool" ? (
                        <CategoryIcon category={item.category} />
                      ) : (
                        <span className="cat-tile" data-tone="violet" aria-hidden="true">
                          <item.icon size={20} />
                        </span>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-text-strong">{item.label}</span>
                        {item.kind === "tool" ? (
                          <span className="block text-xs text-text-muted">{item.category}</span>
                        ) : null}
                      </span>
                      {i === activeIndex ? <kbd className="kbd !static !translate-y-0">↵</kbd> : null}
                    </button>
                  );
                })}
              </div>
            ))
          )}
          {searching && flat.length > 0 ? <p className="search-foot">Searching tools…</p> : null}
        </div>
      ) : null}
    </div>
  );
}
