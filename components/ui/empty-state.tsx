import { House } from "@phosphor-icons/react";
import Link from "next/link";
import { Button } from "./button";

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="card">
      <div className="empty">
        <div className="ill" aria-hidden="true">
          <House size={36} />
        </div>
        <h4>{title}</h4>
        <p>{description}</p>
        {actionHref && actionLabel ? (
          <Link href={actionHref}>
            <Button>{actionLabel}</Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
