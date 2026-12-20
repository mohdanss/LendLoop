import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function PublicFooter() {
  return (
    <footer className="mt-10 border-t border-border pt-8">
      <div className="mx-auto grid max-w-[1100px] gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm leading-6 text-text-muted">
            A neighborhood tool library for borrowing what you need and lending
            what you do not.
          </p>
        </div>
        <div>
          <p className="font-display text-sm font-medium text-text-strong">Product</p>
          <div className="mt-3 space-y-2 text-sm text-text-muted">
            <Link href="/browse" className="block">
              Browse tools
            </Link>
            <Link href="/#how-it-works" className="block">
              How it works
            </Link>
            <Link href="/about" className="block">
              About
            </Link>
          </div>
        </div>
        <div>
          <p className="font-display text-sm font-medium text-text-strong">Legal</p>
          <div className="mt-3 space-y-2 text-sm text-text-muted">
            <Link href="/privacy" className="block">
              Privacy
            </Link>
            <Link href="/terms" className="block">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
