import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownRadioItem } from "@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem";
import { DropdownRadioGroup } from "@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownRadioGroup", () => {
  it("chooses one of its items", async () => {
    const onValueChange = vi.fn();
    render(
      <Menu>
        <DropdownRadioGroup defaultValue="title" onValueChange={onValueChange}>
          <DropdownRadioItem value="title">Title</DropdownRadioItem>
          <DropdownRadioItem value="year">Year</DropdownRadioItem>
        </DropdownRadioGroup>
      </Menu>,
    );
    await open();
    await userEvent.click(await screen.findByRole("menuitemradio", { name: "Year" }));
    expect(onValueChange).toHaveBeenCalledWith("year", expect.anything());
  });
});
