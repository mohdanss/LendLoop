import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  pending: "bg-copper-soft text-warning",
  approved: "bg-sage text-pine",
  declined: "bg-[#f3d6d6] text-danger",
  cancelled: "bg-line/60 text-ink-soft",
  scheduled: "bg-sage text-pine",
  active: "bg-pine text-white",
  returned: "bg-line/70 text-ink",
  overdue: "bg-[#f3d6d6] text-danger",
  available: "bg-sage text-pine",
  on_loan: "bg-copper-soft text-warning",
  trusted: "bg-pine text-white",
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const label = status.replaceAll("_", " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
        tones[status] ?? "bg-line/60 text-ink",
        className,
      )}
    >
      {label}
    </span>
  );
}
