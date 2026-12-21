import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * LendLoop lockup. Renders both theme variants and lets CSS pick one, so the
 * logo never flashes the wrong colour before hydration.
 */
export function Logo({
  href = "/",
  onDark = false,
  height = 28,
  className,
}: {
  href?: string;
  onDark?: boolean;
  height?: number;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="LendLoop home"
      className={cn("brand-lockup", onDark && "brand-lockup-on-dark", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="logo-light"
        src="/brand/lendloop-logo.svg"
        alt=""
        height={height}
        style={{ height }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="logo-dark"
        src="/brand/lendloop-logo-dark.svg"
        alt=""
        height={height}
        style={{ height }}
      />
    </Link>
  );
}

/** Standalone glyph (two interlocked loops) for compact spots. */
export function LogoGlyph({ size = 32 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/lendloop-mark.svg" alt="" width={size} height={size} />
  );
}
