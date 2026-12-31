import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import { useWidthMorph } from "@ValenceLabs/core/components/Button/useWidthMorph";

const Box = ({ width, outer }: { width: number; outer?: (el: HTMLSpanElement | null) => void }) => {
  const ref = useWidthMorph<HTMLSpanElement>(outer);
  return <span ref={ref} style={{ width }} />;
};
Box.displayName = "Box";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useWidthMorph", () => {
  it("eases to a new width when the content changes it", () => {
    const animate = vi.spyOn(HTMLElement.prototype, "animate");
    const { rerender } = render(<Box width={40} />);
    rerender(<Box width={80} />);
    expect(animate).toHaveBeenCalledWith(
      [
        { width: "40px", overflow: "hidden" },
        { width: "80px", overflow: "hidden" },
      ],
      expect.objectContaining({ duration: 220 }),
    );
  });

  it("jumps when motion is reduced", () => {
    reduceMotion();
    const animate = vi.spyOn(HTMLElement.prototype, "animate");
    const { rerender } = render(<Box width={40} />);
    rerender(<Box width={80} />);
    expect(animate).not.toHaveBeenCalled();
  });

  it("hands the element on to an outer ref", () => {
    const outer = vi.fn();
    render(<Box width={40} outer={outer} />);
    expect(outer).toHaveBeenCalledWith(expect.any(HTMLSpanElement));
  });
});
