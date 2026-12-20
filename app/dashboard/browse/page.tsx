"use client";

import { SignedInBrowse } from "@/components/tools/signed-in-browse";

export default function DashboardBrowsePage() {
  return (
    <div>
      <h1 className="page-title">Browse tools</h1>
      <p className="mt-2 text-sm text-text-muted">
        Search neighborhood listings, then open a tool to request dates.
      </p>
      <div className="mt-6">
        <SignedInBrowse />
      </div>
    </div>
  );
}
