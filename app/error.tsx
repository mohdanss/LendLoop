"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto max-w-lg px-4 py-16">
      <h1 className="text-[22px] leading-[30px]">Something went wrong</h1>
      <p className="mt-3 text-sm text-text-muted">
        The page could not be loaded. Try again, and if it keeps happening, come
        back later.
      </p>
      <div className="mt-6">
        <Button onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
