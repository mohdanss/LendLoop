import { Binoculars } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { buttonClass } from "./button";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
  action,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="card">
      <div className="empty">
        <div className="ill" aria-hidden="true">
          <Binoculars size={40} weight="duotone" />
        </div>
        <h4>{title}</h4>
        <p>{description}</p>
        {action}
        {!action && actionHref && actionLabel ? (
          <Link href={actionHref} className={buttonClass()}>
            {actionLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
