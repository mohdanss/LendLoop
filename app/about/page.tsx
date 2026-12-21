import { PublicShell } from "@/components/layout/public-shell";
import { buttonClass } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";

export const metadata = pageMetadata({
  title: "About",
  description:
    "Learn how LendLoop helps neighbors list tools, request dates, approve loans, and close the loop after a return.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <PublicShell>
      <div className="container max-w-3xl py-14 md:py-20">
        <p className="eyebrow">About LendLoop</p>
        <h1 className="display mt-4 !text-[48px]">A shared shed, not a store.</h1>
        <p className="mt-6 text-lg leading-8 text-text-muted">
          LendLoop is a neighborhood utility for sharing tools. Neighbors list
          what they can lend, request what they need for specific dates, and
          keep track of returns. The product is built to make that loop obvious:
          discover, request, approve, borrow, return.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/browse" className={buttonClass("primary", "lg")}>Browse tools</Link>
          <Link href="/sign-up" className={buttonClass("tertiary", "lg")}>Start lending</Link>
        </div>
      </div>
    </PublicShell>
  );
}
