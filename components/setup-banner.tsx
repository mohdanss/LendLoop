"use client";

import { useAppConfig } from "./providers";

export function SetupBanner() {
  const { clerkConfigured, convexConfigured } = useAppConfig();
  if (clerkConfigured && convexConfigured) return null;
  return (
    <div className="alert warning rounded-none border-x-0 border-t-0">
      <div>
        {!convexConfigured ? (
          <p>
            <b>Convex is not connected yet.</b> Public listings stay empty until
            NEXT_PUBLIC_CONVEX_URL is set.
          </p>
        ) : null}
        {!clerkConfigured ? (
          <p>
            <b>Clerk is not configured yet.</b> Sign-in and the dashboard stay
            unavailable until Clerk keys are added.
          </p>
        ) : null}
      </div>
    </div>
  );
}
