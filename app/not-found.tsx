import type { Metadata } from "next";
import Link from "next/link";
import { LoopArt } from "@/components/brand/loop-art";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page is not part of LendLoop.",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="hero grid min-h-screen place-items-center px-5 text-center">
      <LoopArt className="pointer-events-none absolute left-1/2 top-1/2 w-[640px] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-20" />
      <div className="relative max-w-lg">
        <p className="font-mono text-sm font-medium tracking-[0.2em] text-[#8fe6f7]">ERROR 404</p>
        <h1 className="display mt-4 !text-[56px]">This tool has been lent out.</h1>
        <p className="hero-lead mt-5">
          We can&apos;t find that page. It may have moved, or it was never part of
          LendLoop.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className={buttonClass("onbrand", "lg")}>Back to home</Link>
          <Link href="/browse" className={buttonClass("outline-onbrand", "lg")}>Browse tools</Link>
        </div>
      </div>
    </main>
  );
}
