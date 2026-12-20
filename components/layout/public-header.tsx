"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useAppConfig } from "@/components/providers";
import { ThemeToggle } from "@/components/theme-provider";

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const { clerkConfigured } = useAppConfig();
  const pathname = usePathname();

  return (
    <header className="topnav">
      <Logo onDark />
      <nav className="hidden items-center gap-0.5 md:flex">
        <Link href="/#how-it-works" className={pathname === "/" ? "on" : undefined}>
          How it works
        </Link>
        <Link href="/browse" className={pathname === "/browse" ? "on" : undefined}>
          Browse tools
        </Link>
      </nav>
      <div className="ml-auto hidden items-center gap-2 md:flex">
        <ThemeToggle />
        {clerkConfigured ? (
          <>
            <Show when="signed-out">
              <Link href="/sign-in">Sign in</Link>
              <Link href="/sign-up">
                <Button>Get started</Button>
              </Link>
            </Show>
            <Show when="signed-in">
              <Link href="/dashboard">
                <Button variant="secondary">Dashboard</Button>
              </Link>
              <UserButton />
            </Show>
          </>
        ) : (
          <Link href="/sign-in">
            <Button>Get started</Button>
          </Link>
        )}
      </div>
      <button
        className="btn btn-tertiary ml-auto md:hidden"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Menu
      </button>
      {open ? (
        <div className="absolute left-0 right-0 top-14 z-20 space-y-2 border-b border-border bg-surface p-4 md:hidden">
          <Link href="/#how-it-works" className="block text-text-strong" onClick={() => setOpen(false)}>
            How it works
          </Link>
          <Link href="/browse" className="block text-text-strong" onClick={() => setOpen(false)}>
            Browse tools
          </Link>
          <Link href="/sign-in" className="block text-text-strong">
            Sign in
          </Link>
          <Link href="/sign-up" className="block text-text-strong">
            Get started
          </Link>
          <ThemeToggle />
        </div>
      ) : null}
    </header>
  );
}
