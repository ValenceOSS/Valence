import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Stepper } from "@ValenceUI/Stepper";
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

const STEPS = [
  { id: "welcome", label: "Welcome" },
  { id: "account", label: "Your account", detail: "Who runs this server" },
  { id: "done", label: "Finish" },
];

afterEach(() => {
  reducedMotion.current = false;
});

describe("Stepper", () => {
  it("marks the step being shown as the current one, and only that one", () => {
    render(<Stepper label="Setting up" steps={STEPS} current="account" />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");

    expect(items[1]).toHaveAttribute("aria-current", "step");
    expect(items[0]).not.toHaveAttribute("aria-current");
    expect(items[2]).not.toHaveAttribute("aria-current");
  });

  it("ticks the steps already left and numbers the rest", () => {
    render(<Stepper label="Setting up" steps={STEPS} current="account" />);

    const items = within(screen.getByRole("list")).getAllByRole("listitem");

    expect(
      within(items[0] ?? document.body).getByRole("img", { name: "Done" }),
    ).toBeInTheDocument();
    expect(within(items[1] ?? document.body).queryByRole("img", { name: "Done" })).toBeNull();
    expect(items[1]).toHaveTextContent("2");
    expect(items[2]).toHaveTextContent("3");
  });

  it("says how far through the flow it is, for the folded shape", () => {
    render(<Stepper label="Setting up" steps={STEPS} current="done" shape="bar" />);

    expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
    expect(screen.getAllByText("Finish").length).toBeGreaterThan(0);
  });

  it("starts at the first step when the current one is not among them", () => {
    render(<Stepper label="Setting up" steps={STEPS} current="elsewhere" />);

    expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
    expect(within(screen.getByRole("list")).getAllByRole("listitem")[0]).toHaveAttribute(
      "aria-current",
      "step",
    );
  });

  it("still shows every step when motion is reduced", () => {
    reducedMotion.current = true;

    render(<Stepper label="Setting up" steps={STEPS} current="done" />);

    expect(within(screen.getByRole("list")).getAllByRole("img", { name: "Done" })).toHaveLength(2);
    expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
  });
});
