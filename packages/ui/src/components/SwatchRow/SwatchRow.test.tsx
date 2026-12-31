import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SwatchRow } from "@ValenceUI/SwatchRow";

const SWATCHES = [
  { id: "#ffffff", label: "White" },
  { id: "#ffe14d", label: "Yellow" },
];

describe("SwatchRow", () => {
  it("marks the colour in force as pressed and rings it", () => {
    render(
      <SwatchRow label="Text colour" swatches={SWATCHES} value="#ffe14d" onSelect={vi.fn()} />,
    );

    expect(screen.getByRole("button", { name: "Yellow" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Yellow" })).toHaveClass("outline-text");
    expect(screen.getByRole("button", { name: "White" })).toHaveClass("outline-transparent");
  });

  it("tells which colour was pressed", async () => {
    const onSelect = vi.fn();

    render(
      <SwatchRow label="Text colour" swatches={SWATCHES} value="#ffffff" onSelect={onSelect} />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Yellow" }));

    expect(onSelect).toHaveBeenCalledWith("#ffe14d");
  });
});
