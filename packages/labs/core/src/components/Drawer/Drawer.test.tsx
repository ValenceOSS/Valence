import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Drawer } from "@ValenceLabs/core/components/Drawer/Drawer";

describe("Drawer", () => {
  it("slides up its content and closes from its grabber", async () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange} grabLabel="Close queue">
        Up next
      </Drawer>,
    );
    expect(screen.getByText("Up next")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Close queue" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
