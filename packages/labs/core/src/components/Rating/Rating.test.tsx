import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Rating } from "@ValenceLabs/core/components/Rating/Rating";

describe("Rating", () => {
  it("rates by the star pressed", async () => {
    const onValueChange = vi.fn();
    render(<Rating aria-label="Your rating" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(onValueChange).toHaveBeenCalledWith(4);
  });

  it("clears when the chosen star is pressed again", async () => {
    const onValueChange = vi.fn();
    render(
      <Rating aria-label="Your rating" defaultValue={3} clearable onValueChange={onValueChange} />,
    );
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(onValueChange).toHaveBeenCalledWith(null);
  });

  it("reads out a rating that cannot be changed", () => {
    render(<Rating aria-label="Critics" value={4.25} readOnly />);
    expect(screen.getByRole("img", { name: "Critics: 4.3 out of 5" })).toBeInTheDocument();
  });
});
