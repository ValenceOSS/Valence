import { render, screen } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import { describe, expect, it } from "vitest";
import { StackingMark } from "@ValenceUI/StackingMark";

describe("StackingMark", () => {
  it("is a picture with a name where it is given one", () => {
    render(<StackingMark label="Valence" />);

    expect(screen.getByRole("img", { name: "Valence" })).toBeInTheDocument();
  });

  it("is hidden from assistive technology where it has no name", () => {
    const { container } = render(<StackingMark />);

    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });

  it("is drawn already stacked for somebody who asked for less motion", () => {
    const { container } = render(
      <MotionConfig reducedMotion="always">
        <StackingMark />
      </MotionConfig>,
    );
    const layers = [...(container.firstElementChild?.children ?? [])];

    layers.forEach((layer) => {
      expect(layer.getAttribute("style") ?? "").not.toContain("opacity: 0");
    });
  });
});
