import { act, render } from "@testing-library/react";
import { motionValue } from "motion/react";
import { describe, expect, it, vi } from "vitest";
import { HeroDots } from "@ValenceScreens/components/Hero/components/HeroDots/HeroDots";

const NAMES = ["Arrival", "Dune", "Heat"];

describe("HeroDots", () => {
  it("fills the current dot as the hero waits to turn", () => {
    const turn = motionValue(0);
    const { container } = render(
      <HeroDots
        count={3}
        page={1}
        names={NAMES}
        label="Featured"
        onPageChange={vi.fn()}
        turn={turn}
      />,
    );
    expect(container.querySelector("[data-filling]")).not.toBeNull();

    act(() => {
      turn.set(0.5);
    });
    expect(container.querySelector("[data-filling] [style]")).toHaveStyle({ scale: "0.5 1" });
  });
});
