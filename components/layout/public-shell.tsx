"use client";

import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { AppShell } from "./app-shell";
import { PublicFooter } from "./public-footer";
import { PublicHeader } from "./public-header";
import { SetupBanner } from "@/components/setup-banner";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useAppConfig } from "@/components/providers";
import { api } from "@/convex/_generated/api";

// Sign-in and sign-up are focused screens: no site header or footer.
const AUTH_PATHS = ["/sign-in", "/sign-up"];

function PublicFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return (
      <>
        <SetupBanner />
        <main id="main" className="flex-1">
          {children}
        </main>
      </>
    );
  }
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

// Signed-in shell for public routes. It looks up the viewer so the Admin link
// shows here too; the server still enforces admin on every admin call.
function ShellWithViewer({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useConvexAuth();
  const viewer = useQuery(api.users.viewer, isAuthenticated ? {} : "skip");
  return (
    <AppShell variant="app" signedIn isAdmin={viewer?.user?.role === "admin"}>
      {children}
    </AppShell>
  );
}

function SignedInShell({ children }: { children: React.ReactNode }) {
  const { convexConfigured } = useAppConfig();
  if (!convexConfigured) {
    return (
      <AppShell variant="app" signedIn>
        {children}
      </AppShell>
    );
  }
  return <ShellWithViewer>{children}</ShellWithViewer>;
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
      <SignedInShell>
        <SetupBanner />
        {redirectHome ? <PageSkeleton /> : children}
      </SignedInShell>
    );
  }
  return <PublicFrame>{children}</PublicFrame>;
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  const { clerkConfigured } = useAppConfig();
  if (!clerkConfigured) return <PublicFrame>{children}</PublicFrame>;
  return <PublicChrome>{children}</PublicChrome>;
}
