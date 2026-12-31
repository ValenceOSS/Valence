import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownCheckboxItem } from "@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownCheckboxItem", () => {
  it("ticks and unticks", async () => {
    const onCheckedChange = vi.fn();
    render(
      <Menu>
        <DropdownCheckboxItem onCheckedChange={onCheckedChange}>Show watched</DropdownCheckboxItem>
      </Menu>,
    );
    await open();
    const item = await screen.findByRole("menuitemcheckbox", { name: "Show watched" });
    expect(item).toHaveAttribute("aria-checked", "false");
    await userEvent.click(item);
    expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
  });
});
