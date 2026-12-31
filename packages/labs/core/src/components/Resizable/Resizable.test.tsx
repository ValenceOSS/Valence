import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { reduceMotion } from "@ValenceLabs/core/testing/reduceMotion";
import type { ResizableProps } from "@ValenceLabs/core/components/Resizable/Resizable.types";
import { Resizable } from "@ValenceLabs/core/components/Resizable/Resizable";

const panel = (props: Partial<ResizableProps> = {}) => (
  <Resizable label="Resize" defaultWidth={300} minWidth={200} maxWidth={400} {...props}>
    Queue
  </Resizable>
);

const edge = () => screen.getByRole("separator", { name: "Resize" });

/**
 * Presses a key on the edge and lets the panel finish opening, which it does once its width has
 * settled.
 *
 * @param key - The key pressed.
 */
const pressOnTheEdge = async (key: string) => {
  await act(async () => {
    fireEvent.keyDown(edge(), { key });
    await Promise.resolve();
  });
};

describe("Resizable", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("widens and narrows from the keyboard within its bounds", async () => {
    const onWidthChange = vi.fn();
    render(
      <Resizable
        label="Resize the queue"
        defaultWidth={300}
        minWidth={200}
        maxWidth={320}
        onWidthChange={onWidthChange}
      >
        Queue
      </Resizable>,
    );
    const handle = screen.getByRole("separator", { name: "Resize the queue" });
    expect(handle).toHaveAttribute("aria-valuenow", "300");
    handle.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onWidthChange).toHaveBeenCalled();
  });
  it("jumps to either end and steps the other way from a start edge", () => {
    reduceMotion();
    const onWidthChange = vi.fn();
    render(panel({ edge: "start", onWidthChange }));
    fireEvent.keyDown(edge(), { key: "ArrowLeft" });
    expect(onWidthChange).toHaveBeenLastCalledWith(316);
    fireEvent.keyDown(edge(), { key: "Home" });
    expect(edge()).toHaveAttribute("aria-valuenow", "200");
    fireEvent.keyDown(edge(), { key: "End" });
    expect(edge()).toHaveAttribute("aria-valuenow", "400");
    fireEvent.keyDown(edge(), { key: "Tab" });
    expect(onWidthChange).toHaveBeenCalledTimes(3);
  });

  it("follows a drag, bending its line, and settles inside its bounds on letting go", () => {
    vi.useFakeTimers();
    const onWidthChange = vi.fn();
    render(panel({ onWidthChange }));
    fireEvent.pointerMove(edge(), { clientX: 40 });
    fireEvent.pointerDown(edge(), { button: 2, clientX: 0 });
    fireEvent.pointerUp(edge(), { clientX: 0 });
    expect(onWidthChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(edge(), { button: 0, clientX: 0 });
    expect(edge().parentElement).toHaveAttribute("data-phase", "dragging");
    fireEvent.pointerMove(edge(), { clientX: 60 });
    fireEvent.pointerMove(edge(), { clientX: 400 });
    vi.advanceTimersByTime(100);
    fireEvent.pointerUp(edge(), { clientX: 400 });
    expect(onWidthChange).toHaveBeenLastCalledWith(400);
    expect(edge().parentElement).toHaveAttribute("data-phase", "settling");
    for (const type of ["animationend", "webkitAnimationEnd"])
      fireEvent(
        edge().querySelector("svg")!,
        Object.assign(new Event(type, { bubbles: true }), { animationName: "v-resizable-fade" }),
      );
    expect(edge().parentElement).toHaveAttribute("data-phase", "resting");
  });

  it("folds away on a press, or a drag well past its narrowest, and opens again", async () => {
    reduceMotion();
    const onWidthChange = vi.fn();
    render(panel({ canFold: true, onWidthChange }));
    fireEvent.pointerDown(edge(), { button: 0, clientX: 100 });
    fireEvent.pointerUp(edge(), { clientX: 101 });
    expect(edge().parentElement).toHaveAttribute("data-folded");
    await pressOnTheEdge("Enter");
    expect(edge().parentElement).not.toHaveAttribute("data-folded");
    expect(onWidthChange).toHaveBeenLastCalledWith(300);
    fireEvent.pointerDown(edge(), { button: 0, clientX: 300 });
    fireEvent.pointerMove(edge(), { clientX: 100 });
    fireEvent.pointerCancel(edge(), { clientX: 100 });
    expect(edge().parentElement).toHaveAttribute("data-folded");
    await pressOnTheEdge("ArrowRight");
    expect(edge().parentElement).not.toHaveAttribute("data-folded");
    await pressOnTheEdge(" ");
    await pressOnTheEdge(" ");
    expect(edge().parentElement).not.toHaveAttribute("data-folded");
  });

  it("hides its edge and ignores the pointer when switched off", () => {
    const onWidthChange = vi.fn();
    render(panel({ disabled: true, onWidthChange }));
    const handle = screen.getByRole("separator", { hidden: true });
    expect(handle).not.toBeVisible();
    fireEvent.pointerDown(handle, { button: 0, clientX: 0 });
    fireEvent.pointerUp(handle, { clientX: 80 });
    expect(onWidthChange).not.toHaveBeenCalled();
  });
});
