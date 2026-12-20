"use client";

import { UserButton } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import {
  ClipboardList,
  Handshake,
  Inbox,
  LayoutDashboard,
  Search,
  Settings,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { BackendRequired } from "@/components/backend-required";
import { SetupBanner } from "@/components/setup-banner";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";

const links = [
  ["/dashboard", "Overview", LayoutDashboard],
  ["/dashboard/browse", "Browse tools", Search],
  ["/dashboard/listings", "My listings", Wrench],
  ["/dashboard/requests", "My requests", ClipboardList],
  ["/dashboard/incoming", "Incoming requests", Inbox],
  ["/dashboard/loans", "Active loans", Handshake],
  ["/dashboard/settings", "Account settings", Settings],
] as const;

function DashboardFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ensure = useMutation(api.users.ensureCurrentUser);
  const viewer = useQuery(api.users.viewer);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    void ensure();
  }, [ensure]);

  if (viewer === undefined || viewer.user === null) {
    return (
      <div className="p-8">
        <PageSkeleton />
      </div>
    );
  }

  const nav = (
    <nav className="space-y-1">
      {links.map(([href, label, Icon]) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-2 rounded-[8px] px-3 py-2 text-sm font-semibold",
            pathname === href ? "bg-pine text-white" : "hover:bg-sage",
          )}
          onClick={() => setOpen(false)}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
          {label}
        </Link>
      ))}
      {viewer.user.role === "admin" ? (
        <Link
          href="/admin"
          className={cn(
            "block rounded-[8px] px-3 py-2 text-sm font-semibold",
            pathname.startsWith("/admin") ? "bg-pine text-white" : "hover:bg-sage",
          )}
        >
          Admin
        </Link>
      ) : null}
    </nav>
  );

  return (
    <div className="min-h-screen bg-paper">
      <SetupBanner />
      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-64 shrink-0 border-r border-line p-5 md:block">
          <Logo href="/dashboard" />
          <div className="mt-8">{nav}</div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex items-center justify-between border-b border-line px-4 py-4">
            <button
              className="rounded-[8px] border border-line px-3 py-2 text-sm font-semibold md:hidden"
              onClick={() => setOpen((value) => !value)}
            >
              Menu
            </button>
            <p className="hidden text-sm text-ink-soft md:block">
              Signed in as {viewer.user.displayName}
            </p>
            <UserButton />
          </header>
          {open ? <div className="border-b border-line p-4 md:hidden">{nav}</div> : null}
          <div className="p-4 md:p-8">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <BackendRequired>
      <DashboardFrame>{children}</DashboardFrame>
    </BackendRequired>
  );
}
