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
      <h1 className="page-title">List a tool</h1>
      <p className="mt-2 mb-6 text-sm text-text-muted">
        Add the details a neighbor needs before asking to borrow it.
      </p>
      <div className="card max-w-xl p-5">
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
    </div>
  );
}
