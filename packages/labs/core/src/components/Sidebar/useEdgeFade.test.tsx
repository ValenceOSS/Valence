import { fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { describe, expect, it } from "vitest";
import { useEdgeFade } from "@ValenceLabs/core/components/Sidebar/useEdgeFade";

const List = () => {
  const box = useRef<HTMLDivElement>(null);
  const { above, below } = useEdgeFade(box);
  return (
    <div
      ref={box}
      data-testid="box"
      data-above={above || undefined}
      data-below={below || undefined}
    >
      <p>Item</p>
    </div>
  );
};
List.displayName = "List";

describe("useEdgeFade", () => {
  it("tells when there is more above or below", () => {
    render(<List />);
    const box = screen.getByTestId("box");
    Object.defineProperties(box, { scrollHeight: { value: 300 }, clientHeight: { value: 100 } });
    box.scrollTop = 50;
    fireEvent.scroll(box);
    expect(box).toHaveAttribute("data-above");
    expect(box).toHaveAttribute("data-below");
  });
});
