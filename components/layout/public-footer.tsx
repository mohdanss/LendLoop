import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function PublicFooter() {
  return (
    <footer className="site-footer">
      <div className="container grid gap-10 py-14 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo height={30} />
          <p className="mt-4 max-w-xs text-sm leading-6 text-text-muted">
            A neighborhood tool library. Borrow what you need, lend what you
            don&apos;t, and keep good tools in circulation.
          </p>
        </div>
        <div>
          <p className="foot-title">Product</p>
          <Link href="/browse" className="flink">Browse tools</Link>
          <Link href="/#how-it-works" className="flink">How it works</Link>
          <Link href="/sign-up" className="flink">Start lending</Link>
        </div>
        <div>
          <p className="foot-title">Company</p>
          <Link href="/about" className="flink">About</Link>
          <Link href="/design-system" className="flink">Design system</Link>
        </div>
        <div>
          <p className="foot-title">Legal</p>
          <Link href="/privacy" className="flink">Privacy</Link>
          <Link href="/terms" className="flink">Terms</Link>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container flex flex-wrap items-center justify-between gap-2 py-5 text-[13px] text-text-muted">
          <p>© {new Date().getFullYear()} LendLoop. Share more, buy less.</p>
          <p>Built for neighbors.</p>
        </div>
      </div>
    </footer>
  );
}
