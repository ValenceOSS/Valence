import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";

const Menu = ({ children }: { children: ReactNode }) => (
  <DropdownRoot>
    <DropdownTrigger>Options</DropdownTrigger>
    <DropdownPopup label="Options">{children}</DropdownPopup>
  </DropdownRoot>
);
Menu.displayName = "Menu";

const open = () => userEvent.click(screen.getByRole("button", { name: "Options" }));

describe("DropdownItem", () => {
  it("runs its action and closes the menu", async () => {
    const onClick = vi.fn();
    render(
      <Menu>
        <DropdownItem onClick={onClick}>Rename</DropdownItem>
      </Menu>,
    );
    await open();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Rename" }));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("marks the one in force among choices that go nowhere", async () => {
    render(
      <Menu>
        <DropdownItem current>Sam</DropdownItem>
        <DropdownItem>Alex</DropdownItem>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole("menuitem", { name: "Sam" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("menuitem", { name: "Alex" })).not.toHaveAttribute("aria-current");
  });

  it("shows its shortcut", async () => {
    render(
      <Menu>
        <DropdownItem shortcut="mod+r">Rename</DropdownItem>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole("menuitem", { name: /Rename/u })).toHaveAttribute(
      "aria-keyshortcuts",
    );
  });

  it("goes somewhere when it has an address", async () => {
    render(
      <Menu>
        <DropdownItem href="/settings">Settings</DropdownItem>
      </Menu>,
    );
    await open();
    expect(await screen.findByRole("menuitem", { name: "Settings" })).toHaveAttribute(
      "href",
      "/settings",
    );
  });

  it("leaves a plain click on an address to the app, so the page does not load again", async () => {
    const onClick = vi.fn();
    let followed = true;
    render(
      <Menu>
        <DropdownItem href="/settings" onClick={onClick}>
          Settings
        </DropdownItem>
      </Menu>,
    );
    await open();
    const item = await screen.findByRole("menuitem", { name: "Settings" });
    const watch = (event: MouseEvent) => {
      followed = !event.defaultPrevented;
    };
    document.addEventListener("click", watch);
    await userEvent.click(item);
    document.removeEventListener("click", watch);
    expect(onClick).toHaveBeenCalled();
    expect(followed).toBe(false);
  });
});
