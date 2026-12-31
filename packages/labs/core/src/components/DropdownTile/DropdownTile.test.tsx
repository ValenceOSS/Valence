import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DropdownPopup } from "@ValenceLabs/core/components/DropdownPopup/DropdownPopup";
import { DropdownRoot } from "@ValenceLabs/core/components/DropdownRoot/DropdownRoot";
import { DropdownTrigger } from "@ValenceLabs/core/components/DropdownTrigger/DropdownTrigger";
import { DropdownTiles } from "@ValenceLabs/core/components/DropdownTiles/DropdownTiles";
import { DropdownTile } from "@ValenceLabs/core/components/DropdownTile/DropdownTile";

describe("DropdownTile", () => {
  it("reads out the one in force and tells when one is chosen", async () => {
    const onClick = vi.fn();
    render(
      <DropdownRoot>
        <DropdownTrigger>Account</DropdownTrigger>
        <DropdownPopup label="Account">
          <DropdownTiles label="Profiles">
            <DropdownTile face={<span />} current>
              Sam
            </DropdownTile>
            <DropdownTile face={<span />} onClick={onClick}>
              Kit
            </DropdownTile>
          </DropdownTiles>
        </DropdownPopup>
      </DropdownRoot>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    expect(await screen.findByRole("menuitem", { name: "Sam" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "Kit" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
