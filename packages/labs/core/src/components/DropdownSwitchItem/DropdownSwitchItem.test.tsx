import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownSwitchItem } from "@ValenceLabs/core/components/DropdownSwitchItem/DropdownSwitchItem";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownSwitchItem", () => {
  it("switches on and off", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Menu>
        <DropdownSwitchItem defaultChecked onCheckedChange={onCheckedChange}>
          Autoplay
        </DropdownSwitchItem>
      </Menu>,
    );
    await open();
    const item = await screen.findByRole("menuitemcheckbox", { name: "Autoplay" });
    expect(item).toHaveAttribute("aria-checked", "true");
    await userEvent.click(item);
    expect(onCheckedChange).toHaveBeenCalledWith(false, expect.anything());
  });
});
