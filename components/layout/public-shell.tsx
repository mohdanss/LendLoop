"use client";

import { useAuth } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "./app-shell";
import { PublicFooter } from "./public-footer";
import { PublicHeader } from "./public-header";
import { SetupBanner } from "@/components/setup-banner";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useAppConfig } from "@/components/providers";

function PublicFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <SetupBanner />
      <main id="main" className="flex-1">
        {children}
      </main>
      <PublicFooter />
    </>
  );
}

function PublicChrome({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const signedIn = auth.isLoaded && auth.isSignedIn;
  // The marketing landing page is for visitors. A signed-in neighbour goes
  // straight to their dashboard instead of seeing the hero inside the app shell.
  const redirectHome = signedIn && pathname === "/";
  useEffect(() => {
    if (redirectHome) router.replace("/dashboard");
  }, [redirectHome, router]);
  if (signedIn) {
    return (
      <AppShell variant="app" signedIn>
        <SetupBanner />
        {redirectHome ? <PageSkeleton /> : children}
      </AppShell>
    );
  }
  return <PublicFrame>{children}</PublicFrame>;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { clerkConfigured } = useAppConfig();
  if (!clerkConfigured) return <PublicFrame>{children}</PublicFrame>;
  return <PublicChrome>{children}</PublicChrome>;
}
