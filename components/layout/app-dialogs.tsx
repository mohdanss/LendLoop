"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { SettingsDialog } from "@/components/layout/settings-dialog";
import { ListingDialog } from "@/components/tools/listing-dialog";

type Dialogs = { openListing: () => void; openSettings: () => void };

const DialogsContext = createContext<Dialogs>({
  openListing: () => undefined,
  openSettings: () => undefined,
});

export function useAppDialogs() {
  return useContext(DialogsContext);
}

/** App-wide dialogs (create listing, account settings) opened from any CTA. */
export function AppDialogsProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [listing, setListing] = useState(false);
  const [settings, setSettings] = useState(false);
  const openListing = useCallback(() => setListing(true), []);
  const openSettings = useCallback(() => setSettings(true), []);
  const value = useMemo(() => ({ openListing, openSettings }), [openListing, openSettings]);

  // Deep links such as /dashboard?settings=1 or /dashboard/listings?new=1
  useEffect(() => {
    if (!enabled) return;
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect -- one-time read of the URL after mount */
    if (params.get("new") === "1") setListing(true);
    if (params.get("settings") === "1") setSettings(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (params.has("new") || params.has("settings")) {
      params.delete("new");
      params.delete("settings");
      const query = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
    }
  }, [enabled]);

  return (
    <DialogsContext.Provider value={value}>
      {children}
      {enabled ? (
        <>
          <ListingDialog open={listing} onClose={() => setListing(false)} />
          <SettingsDialog open={settings} onClose={() => setSettings(false)} />
        </>
      ) : null}
    </DialogsContext.Provider>
  );
}
