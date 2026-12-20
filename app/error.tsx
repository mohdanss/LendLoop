"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="font-display text-3xl">Something went wrong</h1>
      <p className="mt-3 text-sm text-ink-soft">
        The page could not be loaded. Try again, and if it keeps happening, come
        back later.
      </p>
      <button
        className="mt-6 rounded-[8px] bg-pine px-4 py-2 text-sm font-semibold text-white"
        onClick={reset}
      >
        Try again
      </button>
    </main>
  );
}
