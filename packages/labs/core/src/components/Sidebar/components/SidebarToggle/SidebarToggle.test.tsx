import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SidebarToggle } from "@ValenceLabs/core/components/Sidebar/components/SidebarToggle/SidebarToggle";

describe("SidebarToggle", () => {
  it("says which way it will go", async () => {
    const onToggle = vi.fn();
    const { rerender } = render(<SidebarToggle open onToggle={onToggle} />);
    await userEvent.click(screen.getByRole("button", { name: "Close the sidebar" }));
    expect(onToggle).toHaveBeenCalledOnce();
    rerender(<SidebarToggle open={false} onToggle={onToggle} />);
    expect(screen.getByRole("button", { name: "Open the sidebar" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });
});
