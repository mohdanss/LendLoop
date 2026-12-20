import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-display text-3xl">Page not found</h1>
      <p className="mt-3 text-sm text-ink-soft">
        That page is not part of LendLoop.
      </p>
      <Link href="/" className="mt-6 inline-block text-sm font-semibold text-pine">
        Back to home
      </Link>
    </main>
  );
}
