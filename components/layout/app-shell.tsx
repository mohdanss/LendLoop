"use client";

import { Show, UserButton, useAuth } from "@clerk/nextjs";
import {
  ClipboardText,
  Gear,
  Handshake,
  House,
  Info,
  List,
  MagnifyingGlass,
  ShieldCheck,
  SignIn,
  Tray,
  Wrench,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { NotificationMenu } from "@/components/layout/notification-menu";
import { useAppConfig } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-provider";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: typeof House;
};

const publicNav: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/browse", label: "Browse tools", icon: MagnifyingGlass },
  { href: "/about", label: "About", icon: Info },
];

const signedInNav: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: House },
  { href: "/dashboard/browse", label: "Browse tools", icon: MagnifyingGlass },
  { href: "/dashboard/listings", label: "My listings", icon: Wrench },
  { href: "/dashboard/requests", label: "My requests", icon: ClipboardText },
  { href: "/dashboard/incoming", label: "Incoming requests", icon: Tray },
  { href: "/dashboard/loans", label: "Active loans", icon: Handshake },
  { href: "/dashboard/settings", label: "Account settings", icon: Gear },
];

function titleFor(pathname: string) {
  if (pathname === "/") return "Home";
  if (pathname.startsWith("/browse/")) return "Tool";
  if (pathname === "/browse") return "Browse tools";
  if (pathname.startsWith("/dashboard/tools/")) return "Tool details";
  if (pathname.startsWith("/dashboard/listings/new")) return "List a tool";
  if (pathname.includes("/edit")) return "Edit listing";
  const match = [...signedInNav, ...publicNav].find((item) => item.href === pathname);
  if (match) return match.label;
  if (pathname.startsWith("/admin")) return "Admin";
  if (pathname.startsWith("/sign-in")) return "Sign in";
  if (pathname.startsWith("/sign-up")) return "Get started";
  if (pathname === "/privacy") return "Privacy";
  if (pathname === "/terms") return "Terms";
  return "LendLoop";
}

function isActive(pathname: string, href: string) {
  if (href === "/" || href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  children,
  variant,
  isAdmin = false,
  signedIn = false,
}: {
  children: React.ReactNode;
  variant: "public" | "app";
  isAdmin?: boolean;
  signedIn?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { clerkConfigured } = useAppConfig();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");

  const items = useMemo(() => {
    const base = variant === "app" ? [...signedInNav] : [...publicNav];
    if (variant === "app" && isAdmin) {
      base.push({ href: "/admin", label: "Admin", icon: ShieldCheck });
    }
    return base;
  }, [variant, isAdmin]);

  const matches = items.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="app-frame">
      {!signedIn ? (
        <div className="guest-strip">
          <p>You are browsing as a guest. Sign in to open a tool and request dates.</p>
          <div className="guest-strip-actions">
            <Link href="/sign-in">Sign in</Link>
            <Link href="/sign-up">Get started</Link>
          </div>
        </div>
      ) : null}

      <div className="app-body">
        <aside className="icon-rail" aria-label="Primary">
          <nav className="rail-nav">
            {items.map((item) => {
              const Icon = item.icon;
              const on = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn("rail-link", on && "on")}
                  aria-label={item.label}
                  title={item.label}
                >
                  <Icon size={20} weight={on ? "fill" : "regular"} aria-hidden="true" />
                </Link>
              );
            })}
          </nav>
          {variant === "public" ? (
            <Link href="/sign-in" className="rail-link mt-auto" aria-label="Sign in" title="Sign in">
              <SignIn size={20} aria-hidden="true" />
            </Link>
          ) : (
            <Link
              href="/dashboard/settings"
              className="rail-link mt-auto"
              aria-label="Account settings"
              title="Account settings"
            >
              <Gear size={20} aria-hidden="true" />
            </Link>
          )}
        </aside>

        <div className="app-main">
          <header className="app-topbar">
            <div className="flex min-w-0 items-center gap-3">
              <Logo href={variant === "app" ? "/dashboard" : "/"} onDark />
              <span className="topbar-title">{titleFor(pathname)}</span>
            </div>
            <div className="relative ml-auto hidden min-w-[220px] max-w-sm flex-1 md:block">
              <MagnifyingGlass
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--on-nav-muted)]"
                size={16}
                aria-hidden="true"
              />
              <input
                className="topbar-search"
                placeholder="Find a page"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && matches[0]) {
                    router.push(matches[0].href);
                    setQuery("");
                  }
                }}
                aria-label="Find a page"
              />
              {query.trim() ? (
                <div className="notify-panel left-0 right-auto w-full">
                  {matches.length === 0 ? (
                    <p className="notify-empty">No matching page</p>
                  ) : (
                    matches.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block rounded-xl px-3 py-2 text-sm text-text-strong no-underline hover:bg-surface-2 hover:no-underline"
                        onClick={() => setQuery("")}
                      >
                        {item.label}
                      </Link>
                    ))
                  )}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationMenu signedIn={signedIn} />
              {clerkConfigured ? (
                <>
                  <Show when="signed-out">
                    <Link href="/sign-in" className="topbar-link">
                      Sign in
                    </Link>
                  </Show>
                  <Show when="signed-in">
                    {variant === "public" ? (
                      <Link href="/dashboard" className="topbar-link">
                        Dashboard
                      </Link>
                    ) : null}
                    <UserButton
                      appearance={{
                        elements: { avatarBox: "h-8 w-8" },
                      }}
                    />
                  </Show>
                </>
              ) : (
                <Link href="/sign-in" className="topbar-link">
                  Get started
                </Link>
              )}
              <button
                type="button"
                className="icon-btn menu-btn"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                onClick={() => setMobileOpen((value) => !value)}
              >
                <List size={18} aria-hidden="true" />
              </button>
            </div>
          </header>

          {mobileOpen ? (
            <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
              {items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}

          <div className="app-stage">
            <div className="app-content">{children}</div>
          </div>
        </div>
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
      <div className="app-frame">
        <div className="app-body">
          <aside className="icon-rail" />
          <div className="app-main">
            <header className="app-topbar" />
            <div className="app-stage">
              <div className="app-content">{children}</div>
            </div>
          </div>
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
