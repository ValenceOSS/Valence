import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HoverHighlight } from "@ValenceUI/HoverHighlight";
import type * as MotionReact from "motion/react";

const motion = vi.hoisted(() => ({ isReduced: false }));

vi.mock("motion/react", async () => ({
  ...(await vi.importActual<typeof MotionReact>("motion/react")),
  useReducedMotion: () => motion.isReduced,
  useReducedMotionConfig: () => motion.isReduced,
}));

const SOMEWHERE = { left: 8, top: 4, width: 120, height: 36 };

afterEach(() => {
  motion.isReduced = false;
});

describe("HoverHighlight", () => {
  it("draws nothing while no pointer rests on anything", () => {
    const { container } = render(<HoverHighlight rect={null} />);

    expect(container.querySelector("span")).toBeNull();
  });

  it("appears where it is wanted at once when less motion was asked for", () => {
    motion.isReduced = true;

    const { container } = render(<HoverHighlight rect={SOMEWHERE} />);

    expect(container.querySelector("span")).toBeInTheDocument();
  });
});
