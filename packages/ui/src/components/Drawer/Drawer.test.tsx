import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "@ValenceUI/Drawer";

describe("Drawer", () => {
  it("closes on escape, which is what everyone tries first", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <Drawer label="Search" isOpen onClose={onClose}>
        <p>Filters</p>
      </Drawer>,
    );

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalled();
  });
});
