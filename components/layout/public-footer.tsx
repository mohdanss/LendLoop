import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-paper-raised">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm leading-6 text-ink-soft">
            A neighborhood tool library for borrowing what you need and lending
            what you do not.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold">Product</p>
          <div className="mt-3 space-y-2 text-sm text-ink-soft">
            <Link href="/browse" className="block hover:text-pine">
              Browse tools
            </Link>
            <Link href="/#how-it-works" className="block hover:text-pine">
              How it works
            </Link>
            <Link href="/about" className="block hover:text-pine">
              About
            </Link>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold">Legal</p>
          <div className="mt-3 space-y-2 text-sm text-ink-soft">
            <Link href="/privacy" className="block hover:text-pine">
              Privacy
            </Link>
            <Link href="/terms" className="block hover:text-pine">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
