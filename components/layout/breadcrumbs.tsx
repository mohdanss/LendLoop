"use client";

import { CaretRight } from "@phosphor-icons/react";
import Link from "next/link";
import { breadcrumbsFor } from "@/lib/breadcrumbs";

export function Breadcrumbs({ pathname }: { pathname: string }) {
  const crumbs = breadcrumbsFor(pathname);
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <ol>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} data-current={last || undefined}>
              {last || !crumb.href ? (
                <span aria-current={last ? "page" : undefined}>{crumb.label}</span>
              ) : (
                <Link href={crumb.href}>{crumb.label}</Link>
              )}
              {last ? null : (
                <CaretRight size={12} weight="bold" aria-hidden="true" className="crumb-sep" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
