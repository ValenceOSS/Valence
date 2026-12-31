import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";

describe("ScrollArea", () => {
  it("is a named region when it has a label", async () => {
    render(<ScrollArea label="Episodes">Pilot</ScrollArea>);
    await act(async () => {});
    expect(screen.getByRole("region", { name: "Episodes" })).toHaveTextContent("Pilot");
  });
  it("turns a mouse wheel into sideways scrolling when it runs sideways", async () => {
    const { rerender } = render(
      <ScrollArea label="Cast" direction="horizontal" maxHeight="20rem" fade={0}>
        Cast
      </ScrollArea>,
    );
    await act(async () => {});
    const box = screen.getByRole("region", { name: "Cast" });
    Object.defineProperty(box, "scrollWidth", { value: 900, configurable: true });
    Object.defineProperty(box, "clientWidth", { value: 300, configurable: true });
    const down = new WheelEvent("wheel", { deltaY: 120, cancelable: true });
    fireEvent(box, down);
    expect(box.scrollLeft).toBe(120);
    expect(down.defaultPrevented).toBe(true);
    const across = new WheelEvent("wheel", { deltaX: 120, deltaY: 10, cancelable: true });
    fireEvent(box, across);
    expect(across.defaultPrevented).toBe(false);
    rerender(
      <ScrollArea label="Cast" direction="horizontal" disabled>
        Cast
      </ScrollArea>,
    );
    fireEvent(box, new WheelEvent("wheel", { deltaY: 120, cancelable: true }));
    expect(box.scrollLeft).toBe(120);
  });
});
