"use client";

import { useAppConfig } from "./providers";

export function SetupBanner() {
  const { clerkConfigured, convexConfigured } = useAppConfig();
  if (clerkConfigured && convexConfigured) return null;
  return (
    <div className="border-b border-line bg-copper-soft px-4 py-3 text-sm text-ink">
      {!convexConfigured ? (
        <p>
          Convex is not connected yet. Public listings stay empty until
          NEXT_PUBLIC_CONVEX_URL is set.
        </p>
      ) : null}
      {!clerkConfigured ? (
        <p>
          Clerk is not configured yet. Sign-in and the dashboard stay unavailable
          until Clerk keys are added.
        </p>
      ) : null}
    </div>
  );
}
