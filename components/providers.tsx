"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { createContext, useContext, useMemo } from "react";
import { Toaster } from "sonner";
import { configuredClerkKey, configuredConvexUrl } from "@/lib/utils";

type AppConfig = {
  clerkConfigured: boolean;
  convexConfigured: boolean;
};

const AppConfigContext = createContext<AppConfig>({
  clerkConfigured: false,
  convexConfigured: false,
});

export function useAppConfig() {
  return useContext(AppConfigContext);
}

function ClerkConvexBridge({
  client,
  children,
}: {
  client: ConvexReactClient;
  children: React.ReactNode;
}) {
  return (
    <ConvexProviderWithClerk client={client} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  const clerkKey = configuredClerkKey();
  const convexUrl = configuredConvexUrl();
  const client = useMemo(
    () => (convexUrl ? new ConvexReactClient(convexUrl) : null),
    [convexUrl],
  );

  const config = {
    clerkConfigured: Boolean(clerkKey),
    convexConfigured: Boolean(convexUrl),
  };

  let content = children;
  if (client && clerkKey) {
    content = <ClerkConvexBridge client={client}>{children}</ClerkConvexBridge>;
  } else if (client) {
    content = <ConvexProvider client={client}>{children}</ConvexProvider>;
  }

  const tree = (
    <AppConfigContext.Provider value={config}>
      {content}
      <Toaster position="top-right" richColors />
    </AppConfigContext.Provider>
  );

  if (clerkKey) {
    return <ClerkProvider publishableKey={clerkKey}>{tree}</ClerkProvider>;
  }
  return tree;
}
