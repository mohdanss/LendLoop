"use client";

import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { useAppConfig } from "@/components/providers";

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const { clerkConfigured } = useAppConfig();

  return (
    <header className="border-b border-line bg-paper-raised/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <Link href="/#how-it-works" className="hover:text-pine">
            How it works
          </Link>
          <Link href="/browse" className="hover:text-pine">
            Browse tools
          </Link>
          {clerkConfigured ? (
            <>
              <SignedOut>
                <Link href="/sign-in" className="hover:text-pine">
                  Sign in
                </Link>
                <Link href="/sign-up">
                  <Button>Get started</Button>
                </Link>
              </SignedOut>
              <SignedIn>
                <Link href="/dashboard">
                  <Button variant="secondary">Dashboard</Button>
                </Link>
                <UserButton />
              </SignedIn>
            </>
          ) : (
            <Link href="/sign-in">
              <Button>Get started</Button>
            </Link>
          )}
        </nav>
        <button
          className="rounded-[8px] border border-line px-3 py-2 text-sm font-semibold md:hidden"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Menu
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-line px-4 py-4 md:hidden">
          <Link href="/#how-it-works" className="block" onClick={() => setOpen(false)}>
            How it works
          </Link>
          <Link href="/browse" className="block" onClick={() => setOpen(false)}>
            Browse tools
          </Link>
          <Link href={clerkConfigured ? "/sign-in" : "/sign-in"} className="block">
            Sign in
          </Link>
          <Link href="/sign-up" className="block">
            Get started
          </Link>
        </div>
      ) : null}
    </header>
  );
}
