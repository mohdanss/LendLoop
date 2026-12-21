"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { createContext, useContext, useMemo } from "react";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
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
    <ThemeProvider>
      <AppConfigContext.Provider value={config}>
        {content}
        <Toaster position="top-right" richColors closeButton />
      </AppConfigContext.Provider>
    </ThemeProvider>
  );

  if (clerkKey) {
    return (
      <ClerkProvider
        publishableKey={clerkKey}
        appearance={{
          variables: {
            colorPrimary: "#5631a1",
            colorBackground: "#ffffff",
            borderRadius: "10px",
            fontFamily: "var(--font-body)",
            fontFamilyButtons: "var(--font-display)",
          },
          elements: {
            card: "shadow-none border border-[#e8e7ed] rounded-2xl",
            formButtonPrimary:
              "bg-[#5631a1] hover:bg-[#47278a] shadow-none font-semibold normal-case",
            footerActionLink: "text-[#5631a1] font-semibold",
          },
        }}
      >
        {tree}
      </ClerkProvider>
    );
  }
  return tree;
}
