import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";

describe("GridSizeChooser", () => {
  it("says which size is in force rather than only drawing it differently", () => {
    render(<GridSizeChooser value="small" onValueChange={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Small cards, more per row" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
