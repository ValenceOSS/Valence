import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownGroup", () => {
  it("gathers items under a label", async () => {
    render(
      <Menu>
        <DropdownGroup label="Sort by">
          <DropdownItem>Title</DropdownItem>
        </DropdownGroup>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole("group", { name: "Sort by" })).toContainElement(
      screen.getByRole("menuitem", { name: "Title" }),
    );
  });
});
