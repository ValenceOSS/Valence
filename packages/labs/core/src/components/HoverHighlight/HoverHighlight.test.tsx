import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HoverHighlight } from "@ValenceLabs/core/components/HoverHighlight/HoverHighlight";

const SOMEWHERE = { left: 8, top: 4, width: 120, height: 36 };

describe("HoverHighlight", () => {
  it("fades where it was when the pointer leaves", () => {
    const { container, rerender } = render(<HoverHighlight rect={SOMEWHERE} />);
    rerender(<HoverHighlight rect={null} />);
    const fill = container.querySelector("span");
    expect(fill).not.toHaveAttribute("data-on");
    expect(fill).toHaveStyle({ transform: "translate(8px, 4px)" });
  });
});
