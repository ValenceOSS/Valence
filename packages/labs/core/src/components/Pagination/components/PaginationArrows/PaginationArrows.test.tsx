import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PaginationArrows } from "@ValenceLabs/core/components/Pagination/components/PaginationArrows/PaginationArrows";

describe("PaginationArrows", () => {
  it("goes back from a later page and stops at the last", async () => {
    const onPageChange = vi.fn();
    render(
      <PaginationArrows
        label="Pages"
        count={3}
        page={2}
        onPageChange={onPageChange}
        previousLabel="Previous"
        nextLabel="Next"
      />,
    );
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
