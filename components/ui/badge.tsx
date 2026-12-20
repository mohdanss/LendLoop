import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  pending: "yellow",
  approved: "green",
  declined: "red",
  cancelled: "",
  scheduled: "teal",
  active: "solid",
  returned: "",
  overdue: "red",
  available: "green",
  on_loan: "yellow",
  trusted: "brand",
  skipped: "",
  mock_logged: "teal",
  delivered: "green",
  failed: "red",
  retrying: "yellow",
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
    <span className={cn("badge", tones[status] ?? "", className)}>{label}</span>
  );
}
