"use client";

import { useMutation, useQuery } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { formatIsoDate } from "@/lib/domain/dates";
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
  const [submitted, setSubmitted] = useState(false);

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
      setSubmitted(true);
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
    <div className="max-w-3xl">
      <p className="text-sm font-semibold text-brand-700">{tool.category}</p>
      <h1 className="mt-2 page-title">{tool.name}</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge status={tool.availableToday ? "available" : "on_loan"} />
        {tool.isTrustedLender ? <StatusBadge status="trusted" /> : null}
      </div>
      <p className="mt-4 text-sm leading-7 text-text-muted">{tool.description}</p>
      <p className="mt-2 text-sm">Condition: {tool.condition}</p>
      <p className="mt-1 text-sm">Listed by {tool.ownerDisplayName}</p>

      <section className="mt-8">
        <h2 className="text-[18px] leading-[26px]">Reserved dates</h2>
        {tool.reservedRanges.length === 0 ? (
          <p className="mt-2 text-sm text-text-muted">No approved loans yet.</p>
        ) : (
          <ul className="mt-2 space-y-1 text-sm">
            {tool.reservedRanges.map((range) => (
              <li key={`${range.startDate}-${range.endDate}`}>
                {formatIsoDate(range.startDate)} – {formatIsoDate(range.endDate)}
              </li>
            ))}
          </ul>
        )}
      </section>

      {tool.isOwnListing ? (
        <p className="mt-8 text-sm text-text-muted">
          This is your listing. You cannot request your own tool.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 max-w-md space-y-4">
          <h2 className="text-[18px] leading-[26px]">Request this tool</h2>
          <div>
            <Label htmlFor="startDate">Start date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="endDate">End date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>
          <FieldError message={error} />
          <Button type="submit" disabled={pending}>
            {pending ? "Sending..." : "Send request"}
          </Button>
          {submitted ? (
            <p className="text-sm font-semibold text-link">Request submitted.</p>
          ) : null}
        </form>
      )}
    </div>
  );
}
