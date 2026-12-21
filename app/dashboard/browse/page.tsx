"use client";

import { SignedInBrowse } from "@/components/tools/signed-in-browse";
import { PageHeader } from "@/components/ui/page-header";

export default function DashboardBrowsePage() {
  return (
    <div>
      <PageHeader eyebrow="Neighborhood shed" title="Browse tools" lead="Search neighborhood listings, then open a tool to request dates." />
      <div className="mt-6">
        <SignedInBrowse />
      </div>
    </div>
  );
}
