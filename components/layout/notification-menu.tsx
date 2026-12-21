"use client";

import { Bell } from "@phosphor-icons/react";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { api } from "@/convex/_generated/api";
import { formatTimestamp } from "@/lib/domain/dates";

export function NotificationMenu({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { isAuthenticated } = useConvexAuth();
  const events = useQuery(
    api.automationActivity.listRecentForViewer,
    signedIn && isAuthenticated ? {} : "skip",
  );

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const count = signedIn && events ? events.length : 0;

  return (
    <div className="relative" ref={root}>
      <button
        type="button"
        className="icon-btn"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Notifications"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
        {count > 0 ? <span className="icon-btn-count">{count}</span> : null}
      </button>
      {open ? (
        <div className="notify-panel" role="dialog" aria-label="Notifications">
          <div className="notify-head">
            <p className="font-display text-sm text-text-strong">Notifications</p>
            {signedIn ? (
              <Link href="/dashboard/requests" onClick={() => setOpen(false)}>
                Requests
              </Link>
            ) : null}
          </div>
          {!signedIn ? (
            <div className="notify-empty">
              <p>Sign in to see request and reminder activity.</p>
              <Link href="/sign-in" onClick={() => setOpen(false)}>
                Sign in
              </Link>
            </div>
          ) : events === undefined ? (
            <div className="notify-empty">
              <div className="skel h-4 w-40" />
              <div className="skel mt-2 h-4 w-28" />
            </div>
          ) : events.length === 0 ? (
            <div className="notify-empty">
              <p>No notifications yet. Request a tool or list one to start.</p>
            </div>
          ) : (
            <ul className="notify-list">
              {events.map((event) => (
                <li key={event._id}>
                  <p>{event.summary}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span>{formatTimestamp(event.createdAt)}</span>
                    <StatusBadge status={event.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
