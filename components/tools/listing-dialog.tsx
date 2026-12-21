"use client";

import { useMutation } from "convex/react";
import { toast } from "sonner";
import { ListingForm } from "@/components/tools/listing-form";
import { Modal } from "@/components/ui/modal";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import type { ListingInput } from "@/lib/validation/listing";

export type EditableTool = Partial<ListingInput> & { _id: Id<"tools"> };

/** One dialog for both publishing a new listing and editing an existing one. */
export function ListingDialog({
  open,
  tool,
  onClose,
}: {
  open: boolean;
  tool?: EditableTool | null;
  onClose: () => void;
}) {
  const create = useMutation(api.tools.create);
  const update = useMutation(api.tools.update);
  const editing = Boolean(tool);

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="Lending"
      title={editing ? "Edit listing" : "List a tool"}
      description={
        editing
          ? "Update what neighbors see before they ask to borrow it."
          : "Add the details a neighbor needs before asking to borrow it."
      }
    >
      <ListingForm
        key={tool?._id ?? "new"}
        initial={tool ?? undefined}
        submitLabel={editing ? "Save changes" : "Publish listing"}
        onCancel={onClose}
        onSubmit={async (values) => {
          try {
            if (tool) {
              await update({ toolId: tool._id, ...values });
              toast.success("Listing saved.");
            } else {
              await create(values);
              toast.success("Listing published.");
            }
            onClose();
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Could not save the listing.",
            );
            throw error;
          }
        }}
      />
    </Modal>
  );
}
