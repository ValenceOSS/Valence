import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Shuffle as ShuffleIcon } from "@keyline-icons/react";
import { BarButton } from "@ValenceScreens/components/BarButton/BarButton";

describe("BarButton", () => {
  it("says when the thing it stands for is on", () => {
    render(<BarButton label="Stop shuffling" glyph={ShuffleIcon} isLit onClick={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Stop shuffling" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
