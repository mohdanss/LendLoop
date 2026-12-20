"use client";

import { useMutation, useQuery } from "convex/react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ListingForm } from "@/components/tools/listing-form";
import { PageSkeleton } from "@/components/ui/skeleton";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function EditListingPage() {
  const params = useParams<{ toolId: string }>();
  const tool = useQuery(api.tools.getMine, {
    toolId: params.toolId as Id<"tools">,
  });
  const update = useMutation(api.tools.update);
  const router = useRouter();

  if (tool === undefined) return <PageSkeleton />;

  return (
    <div>
      <h1 className="page-title">Edit listing</h1>
      <div className="card mt-6 max-w-xl p-5">
        <ListingForm
          initial={tool}
          submitLabel="Save changes"
          onSubmit={async (values) => {
            try {
              await update({ toolId: tool._id, ...values });
              toast.success("Listing saved.");
              router.push("/dashboard/listings");
            } catch (error) {
              toast.error(
                error instanceof Error ? error.message : "Could not save listing.",
              );
              throw error;
            }
          }}
        />
      </div>
    </div>
  );
}
