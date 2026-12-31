import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";

describe("Pagination", () => {
  it("moves page by page with its arrows", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        look="arrows"
        label="Pages"
        count={3}
        page={0}
        onPageChange={onPageChange}
        previousLabel="Previous"
        nextLabel="Next"
      />,
    );
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it("jumps straight to a page with its dots", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        look="dots"
        label="Slides"
        count={3}
        page={0}
        onPageChange={onPageChange}
        names={["Films", "Shows", "Music"]}
      />,
    );
    expect(screen.getByRole("button", { name: "Show Films" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await userEvent.click(screen.getByRole("button", { name: "Show Music" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});
