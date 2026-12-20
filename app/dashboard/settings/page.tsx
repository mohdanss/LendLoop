"use client";

import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";

export default function SettingsPage() {
  const me = useQuery(api.users.me);
  const update = useMutation(api.users.updateDisplayName);
  const [displayName, setDisplayName] = useState<string | null>(null);

  if (me === undefined) return <PageSkeleton />;
  if (!me) return <p>Account details are unavailable.</p>;

  const value = displayName ?? me.displayName;

  return (
    <div className="max-w-lg">
      <h1 className="page-title">Account settings</h1>
      <p className="mt-2 text-sm text-text-muted">{me.email}</p>
      <form
        className="card mt-6 space-y-4 p-5"
        onSubmit={async (event) => {
          event.preventDefault();
          try {
            await update({ displayName: value });
            toast.success("Display name saved.");
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not save settings.",
            );
          }
        }}
      >
        <div>
          <Label htmlFor="displayName">Display name</Label>
          <Input
            id="displayName"
            value={value}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </div>
        <Button type="submit">Save changes</Button>
      </form>
    </div>
  );
}
