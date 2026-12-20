"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import {
  TOOL_CATEGORIES,
  TOOL_CONDITIONS,
  TOOL_DESCRIPTION_MAX,
  TOOL_NAME_MAX,
} from "@/lib/domain/constants";
import {
  listingFieldErrors,
  listingSchema,
  type ListingInput,
} from "@/lib/validation/listing";

export function ListingForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<ListingInput>;
  submitLabel: string;
  onSubmit: (values: ListingInput) => Promise<void>;
}) {
  const [values, setValues] = useState<ListingInput>({
    name: initial?.name ?? "",
    category: initial?.category ?? "Power tools",
    condition: initial?.condition ?? "Good",
    description: initial?.description ?? "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ListingInput, string>>>(
    {},
  );
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const nextErrors = listingFieldErrors(values);
    setErrors(nextErrors);
    const parsed = listingSchema.safeParse(values);
    if (!parsed.success) return;
    setPending(true);
    setSuccess(false);
    try {
      await onSubmit(parsed.data);
      setSuccess(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4">
      <div>
        <Label htmlFor="name">Tool name</Label>
        <Input
          id="name"
          value={values.name}
          maxLength={TOOL_NAME_MAX}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
        />
        <FieldError message={errors.name} />
      </div>
      <div>
        <Label htmlFor="category">Category</Label>
        <select
          id="category"
          className="h-11 w-full rounded-[8px] border border-line bg-paper-raised px-3 text-sm"
          value={values.category}
          onChange={(event) =>
            setValues({
              ...values,
              category: event.target.value as ListingInput["category"],
            })
          }
        >
          {TOOL_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <FieldError message={errors.category} />
      </div>
      <div>
        <Label htmlFor="condition">Condition</Label>
        <select
          id="condition"
          className="h-11 w-full rounded-[8px] border border-line bg-paper-raised px-3 text-sm"
          value={values.condition}
          onChange={(event) =>
            setValues({
              ...values,
              condition: event.target.value as ListingInput["condition"],
            })
          }
        >
          {TOOL_CONDITIONS.map((condition) => (
            <option key={condition}>{condition}</option>
          ))}
        </select>
        <FieldError message={errors.condition} />
      </div>
      <div>
        <Label htmlFor="description">Short description</Label>
        <Textarea
          id="description"
          value={values.description}
          maxLength={TOOL_DESCRIPTION_MAX}
          onChange={(event) =>
            setValues({ ...values, description: event.target.value })
          }
        />
        <p className="mt-1 text-xs text-ink-soft">
          {values.description.length}/{TOOL_DESCRIPTION_MAX}
        </p>
        <FieldError message={errors.description} />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : submitLabel}
      </Button>
      {success ? (
        <p className="text-sm font-semibold text-pine" role="status">
          Listing saved.
        </p>
      ) : null}
    </form>
  );
}
