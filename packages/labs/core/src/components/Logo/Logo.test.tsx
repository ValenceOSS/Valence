import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Logo } from "@ValenceLabs/core/components/Logo/Logo";

/**
 * The box the mark is drawn in, which is the element taking the size.
 *
 * @param container - What was rendered.
 * @returns The box.
 */
const boxOf = (container: HTMLElement): HTMLElement => {
  const box = container.querySelector("span");

  if (box === null) {
    throw new Error("The logo drew nothing.");
  }

  return box;
};

describe("Logo", () => {
  it("says what it is where it stands for the whole name", () => {
    render(<Logo label="Valence" />);

    expect(screen.getByRole("img", { name: "Valence" })).toBeInTheDocument();
  });

  it("is hidden from anything reading the page where a name sits beside it", () => {
    const { container } = render(<Logo />);

    expect(boxOf(container)).toHaveAttribute("aria-hidden", "true");
  });
});
