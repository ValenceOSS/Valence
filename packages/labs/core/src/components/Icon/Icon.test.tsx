import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  ChevronRight as ChevronRightIcon,
  Home as HomeIcon,
  Pause as PauseIcon,
  Play as PlayIcon,
} from "@keyline-icons/react";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";

/**
 * The drawing an icon rendered as.
 *
 * @param container - What was rendered.
 * @returns The drawing.
 */
const glyphOf = (container: HTMLElement): SVGSVGElement => {
  const glyph = container.querySelector("svg");

  if (glyph === null) {
    throw new Error("The icon drew nothing.");
  }

  return glyph;
};

describe("Icon", () => {
  it("is hidden from anything reading the page, since a glyph beside a label says nothing", () => {
    const { container } = render(<Icon of={HomeIcon} />);

    expect(glyphOf(container)).toHaveAttribute("aria-hidden", "true");
  });

  it("says what it means where it stands on its own", () => {
    render(<Icon of={HomeIcon} label="Home" />);

    expect(screen.getByRole("img", { name: "Home" })).toBeInTheDocument();
  });

  it("holds its lines at the weight asked for, whatever size it is drawn at", () => {
    const { container: small } = render(<Icon of={HomeIcon} size={12} weight={1.5} />);
    const { container: large } = render(<Icon of={HomeIcon} size={24} weight={1.5} />);

    expect([
      glyphOf(small).getAttribute("stroke-width"),
      glyphOf(large).getAttribute("stroke-width"),
    ]).toEqual(["3", "1.5"]);
  });

  it("draws the other icon instead while what it stands for is in force", () => {
    const { container: off } = render(<Icon of={PlayIcon} whenActive={PauseIcon} />);
    const { container: on } = render(<Icon of={PlayIcon} whenActive={PauseIcon} isActive />);
    const { container: pause } = render(<Icon of={PauseIcon} isActive />);

    expect(off.innerHTML).not.toBe(on.innerHTML);
    expect(on.querySelector("path")?.getAttribute("d")).toBe(
      pause.querySelector("path")?.getAttribute("d"),
    );
  });

  it("mirrors an arrow along the line of text where the page runs right to left, and nothing else", () => {
    const { container, rerender } = render(<Icon of={ChevronRightIcon} />);

    expect(container.firstElementChild).toHaveClass("rtl:-scale-x-100");

    rerender(<Icon of={PlayIcon} />);

    expect(container.firstElementChild).not.toHaveClass("rtl:-scale-x-100");
  });
});
