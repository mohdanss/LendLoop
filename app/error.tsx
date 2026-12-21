"use client";

import { WarningCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center px-5">
      <div className="card card-b max-w-md text-center">
        <span className="cat-tile lg mx-auto" data-tone="violet">
          <WarningCircle size={30} weight="duotone" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl">Something went wrong</h1>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          The page could not be loaded. Try again, and if it keeps happening,
          come back in a little while.
        </p>
        <div className="mt-6">
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </main>
  );
}
