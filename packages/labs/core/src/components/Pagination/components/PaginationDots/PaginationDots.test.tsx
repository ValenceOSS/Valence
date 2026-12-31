import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PaginationDots } from "@ValenceLabs/core/components/Pagination/components/PaginationDots/PaginationDots";

describe("PaginationDots", () => {
  it("names each page by its number when it has no name", async () => {
    const onPageChange = vi.fn();
    render(<PaginationDots label="Slides" count={2} page={0} onPageChange={onPageChange} />);
    await userEvent.click(screen.getByRole("button", { name: "Show page 2" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });
});
