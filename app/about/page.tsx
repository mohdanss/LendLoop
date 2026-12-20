import { PublicShell } from "@/components/layout/public-shell";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Learn how LendLoop helps neighbors list tools, request dates, approve loans, and close the loop after a return.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="page-title">About LendLoop</h1>
        <p className="mt-4 text-base leading-7 text-text-muted">
          LendLoop is a neighborhood utility for sharing tools. Neighbors list
          what they can lend, request what they need for specific dates, and
          keep track of returns. The product is built to make that loop obvious:
          discover, request, approve, borrow, return.
        </p>
      </main>
    </PublicShell>
  );
}
