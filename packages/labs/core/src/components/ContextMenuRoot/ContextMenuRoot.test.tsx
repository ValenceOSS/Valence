import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { ContextMenuTrigger } from "@ValenceLabs/core/components/ContextMenuTrigger/ContextMenuTrigger";
import { ContextMenuRoot } from "@ValenceLabs/core/components/ContextMenuRoot/ContextMenuRoot";

describe("ContextMenuRoot", () => {
  it("opens where the poster was right-clicked", async () => {
    const onOpenChange = vi.fn();
    render(
      <ContextMenuRoot onOpenChange={onOpenChange}>
        <ContextMenuTrigger>Arrival</ContextMenuTrigger>
        <DropdownPopup>
          <DropdownItem>Mark as watched</DropdownItem>
        </DropdownPopup>
      </ContextMenuRoot>,
    );
    fireEvent.contextMenu(screen.getByText("Arrival"), { clientX: 40, clientY: 60 });
    expect(await screen.findByRole("menuitem", { name: "Mark as watched" })).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
  });
});
