import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 text-ink">
      <span
        aria-hidden="true"
        className="grid h-8 w-8 place-items-center rounded-[8px] bg-pine text-sm font-bold text-white"
      >
        Ll
      </span>
      <span className="font-display text-xl tracking-tight">LendLoop</span>
    </Link>
  );
}
