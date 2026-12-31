import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RevealItem } from "@ValenceUI/RevealItem";
import { snapRowContext } from "@ValenceUI/snapRowContext";
import type * as MotionModule from "motion/react";

const { reducedMotion } = vi.hoisted(() => ({ reducedMotion: { current: false } }));

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof MotionModule>("motion/react");

  return {
    ...actual,
    useReducedMotion: () => reducedMotion.current,
    useReducedMotionConfig: () => reducedMotion.current,
  };
});

describe("RevealItem", () => {
  it("still shows its contents where somebody would rather things did not move", () => {
    reducedMotion.current = true;

    render(
      <ul>
        <RevealItem index={3}>Dune</RevealItem>
      </ul>,
    );

    expect(screen.getByRole("listitem")).toHaveTextContent("Dune");

    reducedMotion.current = false;
  });

  it("holds still in a row that snaps to it, and has what it holds do the arriving", () => {
    render(
      <ul>
        <snapRowContext.Provider value={true}>
          <RevealItem index={0} className="w-72">
            Arrival
          </RevealItem>
        </snapRowContext.Provider>
      </ul>,
    );

    const item = screen.getByRole("listitem");
    const arriving = screen.getByText("Arrival");

    expect(item).toHaveClass("w-72");
    expect(arriving).not.toBe(item);
    expect(arriving.parentElement).toBe(item);
  });
});
