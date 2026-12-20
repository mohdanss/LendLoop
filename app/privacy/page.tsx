import { PublicShell } from "@/components/layout/public-shell";

export default function PrivacyPage() {
  return (
    <PublicShell>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="font-display text-4xl">Privacy</h1>
        <p className="mt-4 text-base leading-7 text-ink-soft">
          This is a placeholder privacy page for the take-home assignment.
          Public pages show tool names and categories only. Account, request,
          and loan details are available only to the people involved or to
          administrators.
        </p>
      </main>
    </PublicShell>
  );
}
