import { PublicShell } from "@/components/layout/public-shell";

export default function AboutPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-4xl">About LendLoop</h1>
        <p className="mt-4 text-base leading-7 text-ink-soft">
          LendLoop is a neighborhood utility for sharing tools. Neighbors list
          what they can lend, request what they need for specific dates, and
          keep track of returns. The product is built to make that loop obvious:
          discover, request, approve, borrow, return.
        </p>
      </main>
    </PublicShell>
  );
}
