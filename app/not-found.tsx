import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page is not part of LendLoop.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-[22px] leading-[30px]">Page not found</h1>
      <p className="mt-3 text-sm text-text-muted">
        That page is not part of LendLoop.
      </p>
      <Link href="/" className="mt-6 inline-block text-sm font-semibold text-link">
        Back to home
      </Link>
    </main>
  );
}
