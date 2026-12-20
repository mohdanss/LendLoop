"use client";

import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ListingForm } from "@/components/tools/listing-form";
import { api } from "@/convex/_generated/api";

export default function NewListingPage() {
  const create = useMutation(api.tools.create);
  const router = useRouter();
  return (
    <div>
      <h1 className="font-display text-4xl">List a tool</h1>
      <p className="mt-2 mb-6 text-sm text-ink-soft">
        Add the details a neighbor needs before asking to borrow it.
      </p>
      <ListingForm
        submitLabel="Publish listing"
        onSubmit={async (values) => {
          try {
            await create(values);
            toast.success("Listing published.");
            router.push("/dashboard/listings");
          } catch (error) {
            toast.error(
              error instanceof Error ? error.message : "Could not publish listing.",
            );
            throw error;
          }
        }}
      />
    </div>
  );
}
