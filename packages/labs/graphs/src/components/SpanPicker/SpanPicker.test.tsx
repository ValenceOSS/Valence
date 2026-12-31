import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SpanPicker } from "@ValenceLabs/graphs/components/SpanPicker/SpanPicker";

const values = Array.from({ length: 21 }, (_, i) => i % 5);

describe("SpanPicker", () => {
  it("moves the chosen span with the arrow keys and to either end", async () => {
    const onSpanChange = vi.fn();
    render(
      <SpanPicker
        label="Days shown"
        values={values}
        ceiling={5}
        span={{ start: 5, end: 15 }}
        onSpanChange={onSpanChange}
        tickOf={(i) => `Day ${i}`}
      />,
    );
    const window = screen.getByRole("slider", { name: "Days shown" });
    expect(window).toHaveAttribute("aria-valuetext", "Day 5 to Day 15");
    window.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 6, end: 16 });
    await userEvent.keyboard("{Home}");
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 0, end: 10 });
  });
  it("drags the span, either of its edges, and brings it to a pressed spot", () => {
    const onSpanChange = vi.fn();
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
      DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 40 }),
    );
    render(
      <SpanPicker
        label="Days shown"
        values={values}
        ceiling={5}
        span={{ start: 5, end: 15 }}
        onSpanChange={onSpanChange}
      />,
    );
    const span = screen.getByRole("slider", { name: "Days shown" });
    span.setPointerCapture = vi.fn();
    const [startEdge, endEdge] = span.querySelectorAll("span");
    fireEvent.pointerMove(span, { clientX: 10 });
    expect(onSpanChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(span, { pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(span, { clientX: 300 });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 10, end: 20 });
    fireEvent.pointerUp(span);
    fireEvent.pointerDown(startEdge!, { pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(startEdge!, { clientX: 180 });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 13, end: 15 });
    fireEvent.pointerCancel(startEdge!);
    fireEvent.pointerDown(endEdge!, { pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(endEdge!, { clientX: 0 });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 5, end: 7 });
    fireEvent.pointerUp(endEdge!);
    fireEvent.pointerDown(span.parentElement!, { clientX: 20 });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 0, end: 10 });
    vi.restoreAllMocks();
  });

  it("walks the other way in a right-to-left page and ignores other keys", () => {
    const onSpanChange = vi.fn();
    render(
      <SpanPicker
        label="Days shown"
        values={values}
        ceiling={5}
        span={{ start: 5, end: 15 }}
        onSpanChange={onSpanChange}
      />,
    );
    const span = screen.getByRole("slider", { name: "Days shown" });
    span.parentElement!.style.direction = "rtl";
    fireEvent.keyDown(span, { key: "ArrowLeft" });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 6, end: 16 });
    fireEvent.keyDown(span, { key: "End" });
    expect(onSpanChange).toHaveBeenLastCalledWith({ start: 10, end: 20 });
    onSpanChange.mockClear();
    fireEvent.keyDown(span, { key: "Tab" });
    fireEvent.keyDown(span, { key: "ArrowRight" });
    expect(onSpanChange).toHaveBeenCalledOnce();
  });
});
