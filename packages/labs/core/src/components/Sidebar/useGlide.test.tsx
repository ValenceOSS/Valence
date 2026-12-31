import { render } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it, vi } from "vitest";
import { useGlide } from "@ValenceLabs/core/components/Sidebar/useGlide";

const Items = ({ on }: { on: string }) => {
  const frame = useRef<HTMLDivElement>(null);
  const { mark } = useGlide(frame, on);
  return (
    <div ref={frame}>
      {["a", "b"].map((id) => (
        <div key={id} data-id={id}>
          {id === on ? <span ref={mark} data-testid="mark" /> : null}
        </div>
      ))}
    </div>
  );
};
Items.displayName = "Items";

describe("useGlide", () => {
  it("glides the mark from where it last sat", () => {
    let top = 0;
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function measure(
      this: HTMLElement,
    ) {
      return this.dataset["testid"] === "mark"
        ? new DOMRect(0, top, 100, 30)
        : new DOMRect(0, 0, 200, 200);
    });
    const animate = vi.spyOn(HTMLElement.prototype, "animate");
    const { rerender } = render(<Items on="a" />);
    top = 40;
    rerender(<Items on="b" />);
    expect(animate).toHaveBeenCalledWith(
      [
        expect.objectContaining({ translate: "0px -40px" }),
        expect.objectContaining({ translate: "0 0" }),
      ],
      expect.objectContaining({ duration: 300 }),
    );
    vi.restoreAllMocks();
  });
});
