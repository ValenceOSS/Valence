import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PickerLook } from "@ValenceLabs/core/components/IconPicker/PickerLook";
import { PickerCell } from "@ValenceLabs/core/components/IconPicker/components/PickerCell/PickerCell";

describe("PickerCell", () => {
  it("draws an emoji, pressed when it is the one chosen", () => {
    render(
      <PickerLook value={{ kind: "emoji", colour: "red", chosen: "🎬" }}>
        <PickerCell
          emoji={{ emoji: "🎬", label: "Clapper board", isActive: false }}
          aria-label="Clapper board"
        />
      </PickerLook>,
    );
    expect(screen.getByRole("button", { name: "Clapper board" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
