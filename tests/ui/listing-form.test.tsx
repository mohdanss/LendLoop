/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ListingForm } from "../../components/tools/listing-form";

describe("listing form", () => {
  it("shows validation errors before submitting", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<ListingForm submitLabel="Publish listing" onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Publish listing" }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
