import type { Icon } from "@phosphor-icons/react";
import { StatusBadge } from "@/components/ui/badge";

export type Fact = { icon: Icon; text: string; mono?: boolean };

/**
 * One consistent row for anything that is a record: a listing, request, loan
 * or admin item. Leading tile, title + status, a line of icon facts, an
 * optional detail panel, and a tinted action footer where the destructive
 * action sits apart from the primary ones.
 */
export function RecordCard({
  leading,
  title,
  subtitle,
  status,
  facts,
  actions,
  danger,
  children,
}: {
  leading: React.ReactNode;
  title: string;
  subtitle?: string;
  status?: string;
  facts?: Fact[];
  actions?: React.ReactNode;
  danger?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <article className="card record">
      <div className="record-main">
        {leading}
        <div className="record-body">
          <div className="record-top">
            <h2>{title}</h2>
            {status ? <StatusBadge status={status} /> : null}
          </div>
          {subtitle ? <p className="record-sub">{subtitle}</p> : null}
          {facts && facts.length > 0 ? (
            <ul className="record-facts">
              {facts.map(({ icon: FactIcon, text, mono }) => (
                <li key={text} className={mono ? "num" : undefined}>
                  <FactIcon size={16} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      {children}
      {actions || danger ? (
        <div className="record-actions">
          {actions}
          {danger ? <span className="ml-auto">{danger}</span> : null}
        </div>
      ) : null}
    </article>
  );
}

/** Small tile for non-tool records (requests, loans, people, events). */
export function RecordTile({
  icon: TileIcon,
  tone = "violet",
}: {
  icon: Icon;
  tone?: "violet" | "cyan" | "blue";
}) {
  return (
    <span className="cat-tile lg" data-tone={tone} aria-hidden="true">
      <TileIcon size={26} weight="duotone" />
    </span>
  );
}
