import { ArrowRight, SealCheck } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badge";
import { CategoryIcon } from "@/components/tools/category-icon";

export function ToolCard({
  href,
  name,
  category,
  condition,
  description,
  availableToday,
  trusted,
  cta,
  teaser,
}: {
  href: string;
  name: string;
  category: string;
  condition?: string;
  description?: string;
  availableToday?: boolean;
  trusted?: boolean;
  cta: string;
  teaser?: string;
}) {
  return (
    <Link href={href} className="card hover tool-card">
      <div className="flex items-start gap-3">
        <CategoryIcon category={category} />
        <div className="min-w-0 flex-1">
          <p className="eyebrow !tracking-[0.08em] before:hidden">{category}</p>
          <h3 className="mt-0.5 truncate">{name}</h3>
        </div>
        {availableToday !== undefined ? (
          <StatusBadge status={availableToday ? "available" : "on_loan"} />
        ) : null}
      </div>
      {condition || trusted ? (
        <p className="meta flex items-center gap-2">
          {condition ? <span>{condition} condition</span> : null}
          {trusted ? (
            <span className="inline-flex items-center gap-1 font-semibold text-brand-700">
              <SealCheck size={14} weight="fill" aria-hidden="true" />
              Trusted lender
            </span>
          ) : null}
        </p>
      ) : null}
      {description ? <p className="desc">{description}</p> : null}
      {teaser ? <p className="desc">{teaser}</p> : null}
      <span className="foot">
        {cta}
        <ArrowRight className="arrow" size={16} weight="bold" aria-hidden="true" />
      </span>
    </Link>
  );
}
