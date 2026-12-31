import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BrandGlyph } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph";

describe("BrandGlyph", () => {
  it("is hidden from a screen reader where the words beside it already say it", () => {
    const { container } = render(<BrandGlyph of="safari" />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("stands as an image with a name where it is given one", () => {
    render(<BrandGlyph of="firefox" label="Firefox" />);

    expect(screen.getByRole("img", { name: "Firefox" })).toBeInTheDocument();
  });
});
