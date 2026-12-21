"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

function SettingsForm({ onClose }: { onClose: () => void }) {
  const me = useQuery(api.users.me);
  const update = useMutation(api.users.updateDisplayName);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (me === undefined) {
    return (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-11 w-full" />
      </div>
    );
  }
  if (!me) return <p className="text-sm text-text-muted">Account details are unavailable.</p>;
  const value = displayName ?? me.displayName;

  return (
    <form
      className="space-y-5"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        try {
          await update({ displayName: value });
          toast.success("Display name saved.");
          onClose();
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Could not save settings.",
          );
        } finally {
          setPending(false);
        }
      }}
    >
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={me.email} disabled readOnly />
        <p className="hint mt-1.5">Managed by your sign-in provider.</p>
      </div>
      <div>
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          value={value}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <p className="hint mt-1.5">Neighbors see this name on your listings and requests.</p>
      </div>
      <div className="modal-actions">
        <Button type="button" variant="tertiary" onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={pending}>Save changes</Button>
      </div>
    </form>
  );
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} eyebrow="Account" title="Account settings">
      <SettingsForm onClose={onClose} />
    </Modal>
  );
}
