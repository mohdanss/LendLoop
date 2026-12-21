"use client";

import { ArrowLeft, CalendarBlank, PaperPlaneTilt } from "@phosphor-icons/react";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CategoryIcon } from "@/components/tools/category-icon";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { MAX_LOAN_DAYS } from "@/lib/domain/constants";
import { addUtcDays, formatIsoDate, utcToday } from "@/lib/domain/dates";
import { borrowRequestSchema } from "@/lib/validation/request";

export default function ToolDetailPage() {
  const params = useParams<{ toolId: string }>();
  const router = useRouter();
  const tool = useQuery(api.tools.getAuthenticated, {
    toolId: params.toolId as Id<"tools">,
  });
  const createRequest = useMutation(api.requests.create);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const today = utcToday();

  if (tool === undefined) return <PageSkeleton />;
  if (tool === null) {
    return <p>This tool is no longer listed.</p>;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = borrowRequestSchema.safeParse({ startDate, endDate });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setPending(true);
    setError(undefined);
    try {
      await createRequest({
        toolId: params.toolId as Id<"tools">,
        startDate,
        endDate,
      });
      setRequesting(false);
      toast.success("Request sent. The lender can approve or decline it.");
      router.push("/dashboard/requests");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not send the request.";
      setError(message);
      toast.error(message);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <Link href="/dashboard/browse" className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-link">
        <ArrowLeft size={14} weight="bold" aria-hidden="true" />
        All tools
      </Link>
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="card card-b">
          <div className="flex items-center gap-4">
            <CategoryIcon category={tool.category} large />
            <div className="min-w-0">
              <p className="eyebrow">{tool.category}</p>
              <h1 className="page-title mt-1">{tool.name}</h1>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <StatusBadge status={tool.availableToday ? "available" : "on_loan"} />
            {tool.isTrustedLender ? <StatusBadge status="trusted" /> : null}
          </div>
          <p className="mt-6 text-[15px] leading-7 text-text">{tool.description}</p>
          <dl className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.08em] text-text-muted">Condition</dt>
              <dd className="mt-1 font-semibold text-text-strong">{tool.condition}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.08em] text-text-muted">Listed by</dt>
              <dd className="mt-1 font-semibold text-text-strong">{tool.ownerDisplayName}</dd>
            </div>
          </dl>

          <section className="mt-8 border-t border-border pt-6">
            <h2 className="flex items-center gap-2 text-lg">
              <CalendarBlank size={20} weight="duotone" aria-hidden="true" />
              Reserved dates
            </h2>
            {tool.reservedRanges.length === 0 ? (
              <p className="mt-2 text-sm text-text-muted">No approved loans yet. Every date is open.</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {tool.reservedRanges.map((range) => (
                  <li key={`${range.startDate}-${range.endDate}`} className="rounded-full bg-surface-2 px-3 py-1.5 font-mono text-[13px] text-text-strong">
                    {formatIsoDate(range.startDate)} – {formatIsoDate(range.endDate)}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {tool.isOwnListing ? (
          <div className="card card-b card-tint">
            <h2 className="text-lg">This is your listing</h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              You cannot request your own tool. Neighbors will see it in browse
              and can ask to borrow it.
            </p>
          </div>
        ) : (
          <div className="card card-b card-tint lg:sticky lg:top-24">
            <span className="cat-tile lg" data-tone="violet">
              <CalendarBlank size={28} weight="duotone" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl">Need it for a few days?</h2>
            <p className="mt-2 text-sm leading-6 text-text-muted">
              Pick your dates and {tool.ownerDisplayName} will approve or
              decline. Approved dates are held for you.
            </p>
            <Button size="lg" className="mt-6 w-full" onClick={() => setRequesting(true)}>
              <PaperPlaneTilt size={18} weight="bold" aria-hidden="true" />
              Request this tool
            </Button>
          </div>
        )}
      </div>

      <Modal
        open={requesting}
        onClose={() => setRequesting(false)}
        eyebrow={tool.category}
        title={`Request ${tool.name}`}
        description="Choose the dates you need. The lender gets a notification and replies with a yes or no."
      >
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="startDate">Start date</Label>
              <Input id="startDate" type="date" min={today} value={startDate} aria-invalid={Boolean(error) || undefined} onChange={(event) => setStartDate(event.target.value)} />
            </div>
            <div>
              <Label htmlFor="endDate">End date</Label>
              <Input id="endDate" type="date" min={startDate || today} max={startDate ? addUtcDays(startDate, MAX_LOAN_DAYS - 1) : undefined} value={endDate} aria-invalid={Boolean(error) || undefined} onChange={(event) => setEndDate(event.target.value)} />
            </div>
          </div>
          {tool.reservedRanges.length > 0 ? (
            <p className="hint">
              Already reserved: {tool.reservedRanges.map((range) => `${formatIsoDate(range.startDate)} – ${formatIsoDate(range.endDate)}`).join(", ")}
            </p>
          ) : null}
          <FieldError message={error} />
          <div className="modal-actions">
            <Button type="button" variant="tertiary" onClick={() => setRequesting(false)}>Cancel</Button>
            <Button type="submit" loading={pending}>{pending ? "Sending..." : "Send request"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
