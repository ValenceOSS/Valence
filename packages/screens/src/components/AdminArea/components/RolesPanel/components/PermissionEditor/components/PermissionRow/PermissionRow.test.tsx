import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PermissionRow } from "@ValenceScreens/components/AdminArea/components/RolesPanel/components/PermissionEditor/components/PermissionRow/PermissionRow";

describe("PermissionRow", () => {
  it("cannot be switched while it is shut", async () => {
    const onToggle = vi.fn();

    render(
      <ul>
        <PermissionRow label="Sync lists" detail="" isOn onToggle={onToggle} isDisabled />
      </ul>,
    );

    const toggle = screen.getByRole("switch", { name: "Sync lists" });

    expect(toggle).toBeDisabled();

    await userEvent.click(toggle);

    expect(onToggle).not.toHaveBeenCalled();
  });
});
