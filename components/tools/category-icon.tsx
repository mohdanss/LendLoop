import {
  Car,
  CookingPot,
  Hammer,
  Lightning,
  Plant,
  Tent,
  Wrench,
} from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

const MAP: Record<
  string,
  { icon: typeof Wrench; tone: "cyan" | "blue" | "violet" }
> = {
  "Power tools": { icon: Lightning, tone: "violet" },
  Garden: { icon: Plant, tone: "cyan" },
  Kitchen: { icon: CookingPot, tone: "blue" },
  Camping: { icon: Tent, tone: "cyan" },
  "Hand tools": { icon: Hammer, tone: "blue" },
  Automotive: { icon: Car, tone: "violet" },
  Other: { icon: Wrench, tone: "violet" },
};

export function CategoryIcon({
  category,
  large = false,
}: {
  category: string;
  large?: boolean;
}) {
  const entry = MAP[category] ?? MAP.Other;
  const Icon = entry.icon;
  return (
    <span className={cn("cat-tile", large && "lg")} data-tone={entry.tone} aria-hidden="true">
      <Icon size={large ? 28 : 22} weight="duotone" />
    </span>
  );
}
