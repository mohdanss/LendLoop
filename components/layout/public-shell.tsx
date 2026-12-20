"use client";

import { useAuth } from "@clerk/nextjs";
import { AppShell } from "./app-shell";
import { PublicFooter } from "./public-footer";
import { SetupBanner } from "@/components/setup-banner";
import { useAppConfig } from "@/components/providers";

function PublicChrome({ children }: { children: React.ReactNode }) {
  const { clerkConfigured } = useAppConfig();
  const auth = useAuth();
  const signedIn = clerkConfigured && auth.isLoaded && auth.isSignedIn;

  return (
    <AppShell variant={signedIn ? "app" : "public"} signedIn={Boolean(signedIn)}>
      <SetupBanner />
      <div className="flex-1">{children}</div>
      <PublicFooter />
    </AppShell>
  );
}

function PublicChromeWithoutClerk({ children }: { children: React.ReactNode }) {
  return (
    <AppShell variant="public" signedIn={false}>
      <SetupBanner />
      <div className="flex-1">{children}</div>
      <PublicFooter />
    </AppShell>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { clerkConfigured } = useAppConfig();
  if (!clerkConfigured) {
    return <PublicChromeWithoutClerk>{children}</PublicChromeWithoutClerk>;
  }
  return <PublicChrome>{children}</PublicChrome>;
}
