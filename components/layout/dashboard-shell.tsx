"use client";

import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { BackendRequired } from "@/components/backend-required";
import { SignedInAppShell } from "@/components/layout/app-shell";
import { SetupBanner } from "@/components/setup-banner";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

function DashboardFrame({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { isLoading: convexLoading, isAuthenticated } = useConvexAuth();
  const ensure = useMutation(api.users.ensureCurrentUser);
  const viewer = useQuery(api.users.viewer);
  const [provisionError, setProvisionError] = useState<string>();

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void ensure()
      .then(() => {
        if (!cancelled) setProvisionError(undefined);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setProvisionError(
            error instanceof Error ? error.message : "Could not set up this account.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ensure, isAuthenticated]);

  const waiting =
    !isLoaded ||
    convexLoading ||
    (Boolean(isSignedIn) && viewer === undefined) ||
    (isAuthenticated && viewer?.user === null && !provisionError);

  return (
    <SignedInAppShell isAdmin={viewer?.user?.role === "admin"}>
      <SetupBanner />
      {!isLoaded || convexLoading ? (
        <PageSkeleton />
      ) : isSignedIn && !isAuthenticated ? (
        <EmptyState
          title="Signed in, but listings are locked"
          description="Clerk has a session, but Convex did not accept it. Open this app on localhost so the browser can keep the Clerk session, then refresh."
        />
      ) : provisionError ? (
        <EmptyState
          title="Account setup did not finish"
          description={provisionError}
        />
      ) : waiting ? (
        <PageSkeleton />
      ) : (
        children
      )}
    </SignedInAppShell>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <BackendRequired>
      <DashboardFrame>{children}</DashboardFrame>
    </BackendRequired>
  );
}
