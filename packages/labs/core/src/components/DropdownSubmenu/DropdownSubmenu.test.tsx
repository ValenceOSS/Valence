import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownSubmenu } from "@ValenceLabs/core/components/DropdownSubmenu/DropdownSubmenu";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownSubmenu", () => {
  it("opens a further menu", async () => {
    const onClick = vi.fn();
    render(
      <Menu>
        <DropdownSubmenu label="Add to playlist">
          <DropdownItem onClick={onClick}>Road trip</DropdownItem>
        </DropdownSubmenu>
      </Menu>,
    );
    await open();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Add to playlist" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Road trip" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
