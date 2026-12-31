import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RowOpener } from "@ValenceLabs/core/components/DataTable/components/RowOpener/RowOpener";

describe("RowOpener", () => {
  it("opens a row without choosing it", async () => {
    const onToggle = vi.fn();
    const onRow = vi.fn();
    render(
      <div onClick={onRow} role="presentation">
        <RowOpener open={false} label="Show episodes" onToggle={onToggle} />
      </div>,
    );
    const opener = screen.getByRole("button", { name: "Show episodes" });
    expect(opener).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(opener);
    expect(onToggle).toHaveBeenCalledOnce();
    expect(onRow).not.toHaveBeenCalled();
  });
});
