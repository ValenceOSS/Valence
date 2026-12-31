import { fireEvent, render } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useScrollEdges } from "@ValenceUI/useScrollEdges";

/**
 * A box that scrolls, saying which of its ends have more beyond them.
 *
 * @param isSideways - Whether it scrolls from side to side.
 * @returns The box.
 */
const Scrolled = ({ isSideways = false }: { isSideways?: boolean }) => {
  const box = useRef<HTMLDivElement | null>(null);
  const { isBefore, isAfter } = useScrollEdges(box, 24, isSideways);

  return (
    <div ref={box} data-before={isBefore.toString()} data-after={isAfter.toString()}>
      <p>inside</p>
    </div>
  );
};

describe("useScrollEdges", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("finds nothing beyond either end while everything fits", () => {
    const { container } = render(<Scrolled />);

    expect(container.firstElementChild).toHaveAttribute("data-before", "false");
    expect(container.firstElementChild).toHaveAttribute("data-after", "false");
  });

  it("finds more below until the box is scrolled to the foot", () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);

    const { container } = render(<Scrolled />);
    const box = container.firstElementChild;

    expect(box).toHaveAttribute("data-after", "true");

    vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockReturnValue(300);

    if (box !== null) {
      fireEvent.scroll(box);
    }

    expect(box).toHaveAttribute("data-before", "true");
    expect(box).toHaveAttribute("data-after", "false");
  });

  it("reads a sideways box by its width and how far along it is", () => {
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(400);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, "scrollLeft", "get").mockReturnValue(150);

    const { container } = render(<Scrolled isSideways />);

    expect(container.firstElementChild).toHaveAttribute("data-before", "true");
    expect(container.firstElementChild).toHaveAttribute("data-after", "true");
  });
});
