import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RenameDeviceDialog } from "@ValenceScreens/components/DeviceList/components/RenameDeviceDialog/RenameDeviceDialog";

const draw = (
  renamed: string | null = "Kitchen iPad",
  onRename = vi.fn((_name: string | null) => Promise.resolve()),
  onClose = vi.fn(),
) => {
  render(
    <RenameDeviceDialog
      ownName="iPad Pro"
      renamed={renamed}
      isOpen
      onRename={onRename}
      onClose={onClose}
    />,
  );

  return { onRename, onClose, actor: userEvent.setup({ delay: null }) };
};

describe("RenameDeviceDialog", () => {
  it("starts empty, showing its own name, where it was never renamed", () => {
    draw(null);

    expect(screen.getByLabelText("Name")).toHaveValue("");
    expect(screen.getByLabelText("Name")).toHaveAttribute("placeholder", "iPad Pro");
  });

  it("renames the device without the spaces around the name, then closes", async () => {
    const { onRename, onClose, actor } = draw();

    await actor.clear(screen.getByLabelText("Name"));
    await actor.type(screen.getByLabelText("Name"), "  Living room  ");
    await actor.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(onRename).toHaveBeenCalledWith("Living room");
  });

  it("will not save a name longer than the server keeps", async () => {
    const { onRename, onClose, actor } = draw(null);

    await actor.type(screen.getByLabelText("Name"), "x".repeat(81));
    await actor.click(screen.getByRole("button", { name: "Save" }));

    expect(onRename).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("closes without renaming on Cancel", async () => {
    const { onRename, onClose, actor } = draw();

    await actor.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
    expect(onRename).not.toHaveBeenCalled();
  });
});
