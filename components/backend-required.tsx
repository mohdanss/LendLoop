"use client";

import { useQuery } from "convex/react";
import { useAppConfig } from "@/components/providers";

export function BackendRequired({ children }: { children: React.ReactNode }) {
  const { convexConfigured, clerkConfigured } = useAppConfig();
  if (!convexConfigured || !clerkConfigured) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <h1 className="page-title">Connect Clerk and Convex</h1>
        <p className="page-lead">
          This screen uses live authentication and data. Add the keys from
          .env.example, then restart the app. Nothing here is mocked.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export function useReadyQuery() {
  return useQuery;
}
