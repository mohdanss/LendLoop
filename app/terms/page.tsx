import { PublicShell } from "@/components/layout/public-shell";

export default function TermsPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-4xl">Terms</h1>
        <p className="mt-4 text-base leading-7 text-ink-soft">
          This is a placeholder terms page. LendLoop is a demonstration product
          for neighborhood tool sharing. Borrowers and lenders remain
          responsible for the condition and return of shared tools.
        </p>
      </main>
    </PublicShell>
  );
}
