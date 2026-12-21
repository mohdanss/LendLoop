"use client";

import { Show, UserButton } from "@clerk/nextjs";
import { List, X } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { buttonClass } from "@/components/ui/button";
import { useAppConfig } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-provider";

const links = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/browse", label: "Browse tools" },
  { href: "/about", label: "About" },
];

export function PublicHeader() {
  const { clerkConfigured } = useAppConfig();
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const open = openPath === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-header" data-scrolled={scrolled}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="site-header-inner">
        <Logo height={30} />
        <nav className="site-nav ml-8 hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {clerkConfigured ? (
            <>
              <Show when="signed-out">
                <Link href="/sign-in" className="topbar-link">
                  Sign in
                </Link>
                <Link href="/sign-up" className={buttonClass("primary")}>
                  Get started
                </Link>
              </Show>
              <Show when="signed-in">
                <Link href="/dashboard" className={buttonClass("secondary")}>
                  Dashboard
                </Link>
                <UserButton />
              </Show>
            </>
          ) : (
            <Link href="/sign-in" className={buttonClass("primary")}>
              Get started
            </Link>
          )}
        </div>
        <button
          type="button"
          className="icon-btn menu-toggle ml-auto"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpenPath(open ? null : pathname)}
        >
          {open ? <X size={18} aria-hidden="true" /> : <List size={18} aria-hidden="true" />}
        </button>
      </div>
      {open ? (
        <nav id="mobile-menu" className="mobile-menu md:hidden" aria-label="Mobile">
          {links.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpenPath(null)}>
              {link.label}
            </Link>
          ))}
          <Link href="/sign-in" onClick={() => setOpenPath(null)}>
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className={buttonClass("primary", "md", "mt-2 !text-white")}
            onClick={() => setOpenPath(null)}
          >
            Get started
          </Link>
          <div className="mt-2 flex items-center justify-between px-3 text-sm font-semibold text-text-muted">
            Theme <ThemeToggle />
          </div>
        </nav>
      ) : null}
    </header>
  );
}
