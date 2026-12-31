import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Hsv } from "@ValenceLabs/core/components/ColourInput/ColourInput.types";
import { ColourArea } from "@ValenceLabs/core/components/ColourInput/components/ColourArea/ColourArea";

describe("ColourArea", () => {
  it("moves through shades with the arrow keys", async () => {
    const seen: Hsv[] = [];
    const onChange = (next: Hsv) => seen.push(next);
    render(
      <ColourArea
        hsv={{ hue: 200, saturation: 0.5, brightness: 0.5 }}
        onChange={onChange}
        label="Shade"
      />,
    );
    screen.getByRole("slider", { name: "Shade" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    const [next] = seen;
    expect(next?.hue).toBe(200);
    expect(next?.brightness).toBe(0.5);
    expect(next?.saturation).toBeGreaterThan(0.5);
  });
  it("jumps to each edge, in big steps with shift, and ignores other keys", () => {
    const onChange = vi.fn<(next: Hsv) => void>();
    render(
      <ColourArea
        hsv={{ hue: 200, saturation: 0.5, brightness: 0.5 }}
        onChange={onChange}
        label="Shade"
      />,
    );
    const knob = screen.getByRole("slider", { name: "Shade" });
    for (const key of ["ArrowLeft", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"])
      fireEvent.keyDown(knob, { key, shiftKey: true });
    fireEvent.keyDown(knob, { key: "Tab" });
    expect(onChange.mock.calls.map(([next]) => [next.saturation, next.brightness])).toEqual([
      [0.4, 0.5],
      [0.5, 0.6],
      [0.5, 0.4],
      [0, 0.5],
      [1, 0.5],
      [0.5, 1],
      [0.5, 0],
    ]);
  });

  it("follows the pointer across the square while it is held", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ColourArea
        hsv={{ hue: 200, saturation: 0.5, brightness: 0.5 }}
        onChange={onChange}
        label="Shade"
      />,
    );
    const square = screen.getByRole("slider", { name: "Shade" }).parentElement!;
    vi.spyOn(square, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 100 }),
    );
    vi.spyOn(square, "hasPointerCapture").mockReturnValueOnce(false).mockReturnValue(true);
    fireEvent.pointerDown(square, { pointerId: 1, clientX: 50, clientY: 25 });
    expect(onChange).toHaveBeenLastCalledWith({ hue: 200, saturation: 0.25, brightness: 0.75 });
    fireEvent.pointerMove(square, { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(square, { pointerId: 1, clientX: 300, clientY: 200 });
    expect(onChange).toHaveBeenLastCalledWith({ hue: 200, saturation: 1, brightness: 0 });
    onChange.mockClear();
    rerender(
      <ColourArea
        hsv={{ hue: 200, saturation: 0.5, brightness: 0.5 }}
        onChange={onChange}
        label="Shade"
        disabled
      />,
    );
    fireEvent.pointerDown(square, { pointerId: 2, clientX: 50, clientY: 25 });
    expect(onChange).not.toHaveBeenCalled();
  });
});
