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
          // Colours come from the app's theme variables so Clerk follows light/dark.
          variables: {
            colorPrimary: "var(--brand)",
            colorPrimaryForeground: "var(--on-primary)",
            colorBackground: "var(--surface)",
            colorForeground: "var(--text-strong)",
            colorMutedForeground: "var(--text-muted)",
            colorNeutral: "var(--text-strong)",
            colorInput: "var(--surface-2)",
            colorInputForeground: "var(--text-strong)",
            colorDanger: "var(--red-500)",
            colorSuccess: "var(--green-500)",
            borderRadius: "10px",
            fontFamily: "var(--font-body)",
            fontFamilyButtons: "var(--font-display)",
          },
          elements: {
            card: "shadow-none border border-[var(--border)] rounded-2xl",
            formButtonPrimary: "shadow-none font-semibold normal-case",
            headerTitle: "!font-medium",
            footerActionLink: "text-[var(--link)] font-semibold",
          },
        }}
      >
        {tree}
      </ClerkProvider>
    );
  }
  return tree;
}
