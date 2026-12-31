import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StepTrailLines } from "@ValenceUI/StepTrailLines";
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

const LINES = [
  { id: "l1", mark: "quiet", content: "Asked three indexers" },
  { id: "l2", mark: "failed", content: "One could not answer" },
  { id: "l3", mark: "current", content: "Waiting on the rest" },
] as const;

afterEach(() => {
  reducedMotion.current = false;
});

describe("StepTrailLines", () => {
  it("dots a failure red and the newest line lit", () => {
    render(<StepTrailLines lines={LINES} hasNext={false} isSettled />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");

    expect(items[1]?.querySelector(".bg-danger")).not.toBeNull();
    expect(items[2]?.querySelector(".bg-accent")).not.toBeNull();
  });
});
