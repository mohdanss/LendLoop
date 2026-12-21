"use client";

import { useAuth } from "@clerk/nextjs";
import { AppShell } from "./app-shell";
import { PublicFooter } from "./public-footer";
import { PublicHeader } from "./public-header";
import { SetupBanner } from "@/components/setup-banner";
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
  const signedIn = auth.isLoaded && auth.isSignedIn;
  if (signedIn) {
    return (
      <AppShell variant="app" signedIn>
        <SetupBanner />
        {children}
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
