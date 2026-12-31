import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ResizablePanel } from "@ValenceUI/ResizablePanel";
import type * as MotionReact from "motion/react";

const motion = vi.hoisted(() => ({ isReduced: true }));

vi.mock("motion/react", async () => ({
  ...(await vi.importActual<typeof MotionReact>("motion/react")),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

const renderPanel = (onWidthChange = vi.fn()) => {
  render(
    <ResizablePanel
      label="Resize"
      defaultWidth={300}
      minWidth={200}
      maxWidth={400}
      onWidthChange={onWidthChange}
    >
      <p>Held</p>
    </ResizablePanel>,
  );

  return { edge: screen.getByRole("separator", { name: "Resize" }), onWidthChange };
};

afterEach(() => {
  motion.isReduced = true;
});

const renderFolding = (onWidthChange = vi.fn()) => {
  render(
    <ResizablePanel
      label="Resize"
      defaultWidth={300}
      minWidth={200}
      maxWidth={400}
      onWidthChange={onWidthChange}
      canFold
    >
      <p>Held</p>
    </ResizablePanel>,
  );

  const edge = screen.getByRole("separator", { name: "Resize" });

  edge.setPointerCapture = vi.fn();

  return { edge, panel: edge.parentElement, onWidthChange };
};

const press = (edge: HTMLElement, clientX = 500) => {
  fireEvent.pointerDown(edge, { button: 0, clientX, pointerId: 1 });
  fireEvent.pointerUp(edge, { clientX, pointerId: 1 });
};

const letGoSettles = async (edge: HTMLElement) => {
  await waitFor(() => {
    expect(edge.parentElement).not.toHaveAttribute("data-resizing");
  });
};

describe("ResizablePanel", () => {
  it("holds what it is given beside an edge that says how wide it is", () => {
    const { edge } = renderPanel();

    expect(screen.getByText("Held")).toBeInTheDocument();
    expect(edge).toHaveAttribute("aria-valuenow", "300");
    expect(edge).toHaveAttribute("aria-valuemin", "200");
    expect(edge).toHaveAttribute("aria-valuemax", "400");
  });

  it("widens with the left arrow and narrows with the right", () => {
    const { edge, onWidthChange } = renderPanel();

    fireEvent.keyDown(edge, { key: "ArrowLeft" });
    expect(onWidthChange).toHaveBeenLastCalledWith(316);
    expect(edge).toHaveAttribute("aria-valuenow", "316");

    fireEvent.keyDown(edge, { key: "ArrowRight" });
    expect(onWidthChange).toHaveBeenLastCalledWith(300);
  });

  it("goes to its limits with Home and End", () => {
    const { edge, onWidthChange } = renderPanel();

    fireEvent.keyDown(edge, { key: "End" });
    expect(onWidthChange).toHaveBeenLastCalledWith(400);

    fireEvent.keyDown(edge, { key: "Home" });
    expect(onWidthChange).toHaveBeenLastCalledWith(200);
  });

  it("folds down to its edge when the edge is pressed, and opens again at the width it had", async () => {
    const { edge, panel, onWidthChange } = renderFolding();

    press(edge);

    expect(panel?.style.getPropertyValue("--panel-width")).toBe("16px");
    expect(onWidthChange).not.toHaveBeenCalled();

    press(edge);

    expect(panel?.style.getPropertyValue("--panel-width")).toBe("300px");
    expect(onWidthChange).toHaveBeenLastCalledWith(300);

    await letGoSettles(edge);
  });

  it("folds and opens with Enter and Space too", () => {
    const { edge, panel } = renderFolding();

    fireEvent.keyDown(edge, { key: "Enter" });
    expect(panel?.style.getPropertyValue("--panel-width")).toBe("16px");

    fireEvent.keyDown(edge, { key: " " });
    expect(panel?.style.getPropertyValue("--panel-width")).toBe("300px");
  });

  it("opens a folded panel as its edge is dragged out", async () => {
    const { edge, onWidthChange } = renderFolding();

    press(edge);
    fireEvent.pointerDown(edge, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(edge, { clientX: 250, pointerId: 1 });
    fireEvent.pointerUp(edge, { clientX: 250, pointerId: 1 });

    expect(onWidthChange).toHaveBeenLastCalledWith(266);

    await letGoSettles(edge);
  });

  it("folds when its edge is dragged well past its narrowest, and opens at the width it had", async () => {
    const { edge, panel, onWidthChange } = renderFolding();

    fireEvent.pointerDown(edge, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(edge, { clientX: 700, pointerId: 1 });
    fireEvent.pointerUp(edge, { clientX: 700, pointerId: 1 });

    expect(panel?.style.getPropertyValue("--panel-width")).toBe("16px");

    press(edge);

    expect(panel?.style.getPropertyValue("--panel-width")).toBe("300px");
    expect(onWidthChange).toHaveBeenLastCalledWith(300);

    await letGoSettles(edge);
  });

  it("springs back to its narrowest rather than folding when dragged only a little past it", async () => {
    const { edge, onWidthChange } = renderFolding();

    fireEvent.pointerDown(edge, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(edge, { clientX: 620, pointerId: 1 });
    fireEvent.pointerUp(edge, { clientX: 620, pointerId: 1 });

    expect(onWidthChange).toHaveBeenLastCalledWith(200);

    await letGoSettles(edge);
  });

  it("does not fold when pressed unless it was asked to", async () => {
    const { edge, onWidthChange } = renderPanel();

    edge.setPointerCapture = vi.fn();
    press(edge);

    expect(edge.parentElement?.style.getPropertyValue("--panel-width")).toBe("300px");
    expect(onWidthChange).toHaveBeenLastCalledWith(300);

    await letGoSettles(edge);
  });

  it("settles inside its limits however far it is dragged", async () => {
    const { edge, onWidthChange } = renderPanel();

    edge.setPointerCapture = vi.fn();
    fireEvent.pointerDown(edge, { button: 0, clientX: 500, pointerId: 1 });
    fireEvent.pointerMove(edge, { clientX: 100, pointerId: 1 });
    fireEvent.pointerUp(edge, { clientX: 100, pointerId: 1 });

    expect(onWidthChange).toHaveBeenLastCalledWith(400);

    await letGoSettles(edge);
  });

  it("widens with the right arrow when it is the trailing edge that is dragged", () => {
    const onWidthChange = vi.fn();

    render(
      <ResizablePanel
        label="Resize"
        edge="end"
        defaultWidth={300}
        minWidth={200}
        maxWidth={400}
        onWidthChange={onWidthChange}
      >
        <p>Held</p>
      </ResizablePanel>,
    );

    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });

    expect(onWidthChange).toHaveBeenLastCalledWith(316);
  });

  it("puts the edge out of reach while disabled", () => {
    render(
      <ResizablePanel label="Resize" defaultWidth={300} minWidth={200} maxWidth={400} isDisabled>
        <p>Held</p>
      </ResizablePanel>,
    );

    expect(screen.queryByRole("separator")).toBeNull();
  });
});
