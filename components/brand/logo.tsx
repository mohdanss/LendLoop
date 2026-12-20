import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  onDark = false,
}: {
  href?: string;
  onDark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("brand-lockup", onDark && "brand-lockup-on-dark")}
    >
      <span aria-hidden="true" className="brand-mark">
        <span className="brand-mark-core" />
      </span>
      <span className="brand-word">LendLoop</span>
    </Link>
  );
}
