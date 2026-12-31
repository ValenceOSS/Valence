import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Heart } from "@keyline-icons/react";
import { describe, expect, it, vi } from "vitest";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";

describe("Toggle", () => {
  it("presses on and off", async () => {
    const onPressedChange = vi.fn();
    render(<Toggle icon={Heart} label="Favourite" onPressedChange={onPressedChange} />);
    const toggle = screen.getByRole("button", { name: "Favourite" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(toggle);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
});
