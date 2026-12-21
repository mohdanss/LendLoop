"use client";

import { Show, UserButton, useAuth } from "@clerk/nextjs";
import {
  ClipboardText,
  Gear,
  Handshake,
  House,
  List,
  MagnifyingGlass,
  Plus,
  ShieldCheck,
  Tray,
  Wrench,
  X,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { AppDialogsProvider, useAppDialogs } from "@/components/layout/app-dialogs";
import { GlobalSearch } from "@/components/layout/global-search";
import { NotificationMenu } from "@/components/layout/notification-menu";
import { useAppConfig } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-provider";
import { buttonClass } from "@/components/ui/button";

type NavItem = {
  href: string;
  label: string;
  icon: typeof House;
};

type NavGroup = { label: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: House },
      { href: "/dashboard/browse", label: "Browse tools", icon: MagnifyingGlass },
    ],
  },
  {
    label: "Lending",
    items: [
      { href: "/dashboard/listings", label: "My listings", icon: Wrench },
      { href: "/dashboard/incoming", label: "Incoming requests", icon: Tray },
    ],
  },
  {
    label: "Borrowing",
    items: [
      { href: "/dashboard/requests", label: "My requests", icon: ClipboardText },
      { href: "/dashboard/loans", label: "Active loans", icon: Handshake },
    ],
  },
];

const adminGroup: NavGroup = {
  label: "Admin",
  items: [{ href: "/admin", label: "Admin console", icon: ShieldCheck }],
};

function titleFor(pathname: string) {
  if (pathname === "/") return "Home";
  if (pathname.startsWith("/browse/")) return "Tool";
  if (pathname === "/browse") return "Browse tools";
  if (pathname.startsWith("/dashboard/tools/")) return "Tool details";
  const match = [...groups, adminGroup]
    .flatMap((group) => group.items)
    .find((item) => item.href === pathname);
  if (match) return match.label;
  if (pathname.startsWith("/admin")) return "Admin";
  if (pathname === "/about") return "About";
  if (pathname === "/privacy") return "Privacy";
  if (pathname === "/terms") return "Terms";
  return "LendLoop";
}

function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  if (href === "/browse" || href === "/dashboard/browse") {
    return pathname === "/browse" || pathname.startsWith("/browse/") || pathname.startsWith("/dashboard/browse") || pathname.startsWith("/dashboard/tools/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell(props: {
  children: React.ReactNode;
  variant?: "public" | "app";
  isAdmin?: boolean;
  signedIn?: boolean;
}) {
  return (
    <AppDialogsProvider enabled={Boolean(props.signedIn)}>
      <AppShellInner {...props} />
    </AppDialogsProvider>
  );
}

function AppShellInner({
  children,
  isAdmin = false,
  signedIn = false,
}: {
  children: React.ReactNode;
  variant?: "public" | "app";
  isAdmin?: boolean;
  signedIn?: boolean;
}) {
  const pathname = usePathname();
  const { clerkConfigured } = useAppConfig();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const mobileOpen = openPath === pathname;
  const { openListing, openSettings } = useAppDialogs();

  const navGroups = useMemo(
    () => (isAdmin ? [...groups, adminGroup] : groups),
    [isAdmin],
  );
  const flat = navGroups.flatMap((group) => group.items);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenPath(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      {mobileOpen ? (
        <div className="sidebar-scrim" onClick={() => setOpenPath(null)} aria-hidden="true" />
      ) : null}

      <aside className="sidebar" data-open={mobileOpen} aria-label="Primary">
        <div className="sidebar-head">
          <Logo href="/dashboard" />
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-label="Close menu"
            onClick={() => setOpenPath(null)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <nav>
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="nav-group-label">{group.label}</p>
              <div className="grid gap-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const on = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="nav-link"
                      aria-current={on ? "page" : undefined}
                    >
                      <Icon size={20} weight={on ? "fill" : "regular"} aria-hidden="true" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="sidebar-cta">
          <h4>Got a tool gathering dust?</h4>
          <p>List it in two minutes and let a neighbor put it to work.</p>
          <button
            type="button"
            className={buttonClass("onbrand", "sm")}
            onClick={() => {
              setOpenPath(null);
              openListing();
            }}
          >
            <Plus size={14} weight="bold" aria-hidden="true" />
            List a tool
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn mobile-only"
            aria-expanded={mobileOpen}
            aria-label="Open menu"
            onClick={() => setOpenPath(pathname)}
          >
            <List size={18} aria-hidden="true" />
          </button>
          <span className="topbar-title">{titleFor(pathname)}</span>
          <GlobalSearch
            pages={flat}
            onListTool={openListing}
            onOpenSettings={openSettings}
            mobileOpen={searchOpen}
            onMobileClose={() => setSearchOpen(false)}
          />
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <button
              type="button"
              className="icon-btn mobile-search-btn"
              aria-label="Search"
              onClick={() => {
                setSearchOpen(true);
                window.setTimeout(() => document.getElementById("page-search")?.focus(), 0);
              }}
            >
              <MagnifyingGlass size={18} aria-hidden="true" />
            </button>
            <ThemeToggle />
            <NotificationMenu signedIn={signedIn} />
            {signedIn ? (
              <button
                type="button"
                className="icon-btn"
                aria-label="Account settings"
                title="Account settings"
                onClick={openSettings}
              >
                <Gear size={18} aria-hidden="true" />
              </button>
            ) : null}
            {clerkConfigured ? (
              <Show when="signed-in">
                <UserButton appearance={{ elements: { avatarBox: "h-9 w-9" } }} />
              </Show>
            ) : null}
          </div>
        </header>

        <main id="main" className="shell-content page-enter" key={pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function SignedInAppShell({
  children,
  isAdmin,
}: {
  children: React.ReactNode;
  isAdmin: boolean;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return (
      <div className="shell">
        <aside className="sidebar" aria-hidden="true" />
        <div className="shell-main">
          <header className="topbar" />
          <main className="shell-content">{children}</main>
        </div>
      </div>
    );
  }
  if (!isSignedIn) {
    return <>{children}</>;
  }
  return (
    <AppShell variant="app" isAdmin={isAdmin} signedIn>
      {children}
    </AppShell>
  );
}
