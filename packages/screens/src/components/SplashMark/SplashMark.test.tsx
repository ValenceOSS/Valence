import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StackingMarkProps } from "@ValenceLabs/core/components/StackingMark/StackingMark.types";
import { SplashMark } from "./SplashMark";
import { splashMarkTurn } from "./splashMarkTurn";

vi.mock("@ValenceLabs/core/components/StackingMark/StackingMark", () => ({
  StackingMark: ({ startedAt, isLooping, wasLooping, label }: StackingMarkProps) => (
    <span
      role="img"
      aria-label={label}
      data-started={startedAt}
      data-looping={isLooping}
      data-was-looping={wasLooping}
    />
  ),
}));

const startedAt = () => Number(screen.getByRole("img").dataset["started"]);

afterEach(() => {
  vi.restoreAllMocks();
  splashMarkTurn.leftAt = Number.NEGATIVE_INFINITY;
  splashMarkTurn.isLooping = false;
});

describe("SplashMark", () => {
  it("carries on from the mark on the splash screen it took over from", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const first = render(<SplashMark isLooping label="Valence" />);

    clock.mockReturnValue(1140);
    first.unmount();
    render(<SplashMark isLooping label="Valence" />);

    expect(startedAt()).toBe(1000);
  });

  it("carries on from one that has not left yet", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const first = render(<SplashMark isLooping label="First" />);

    clock.mockReturnValue(5000);
    render(<SplashMark isLooping label="Second" />);

    expect(Number(screen.getByRole("img", { name: "Second" }).dataset["started"])).toBe(1000);
    first.unmount();
  });

  it("knows whether the one it took over from was still looping", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const waiting = render(<SplashMark isLooping label="Waiting" />);

    clock.mockReturnValue(3500);
    const failing = render(<SplashMark isLooping={false} label="Failing" />);

    expect(screen.getByRole("img", { name: "Failing" }).dataset["wasLooping"]).toBe("true");
    waiting.unmount();
    failing.unmount();
    render(<SplashMark isLooping={false} label="After" />);

    expect(screen.getByRole("img", { name: "After" }).dataset["wasLooping"]).toBe("false");
  });

  it("stacks from the beginning where the last one left a while ago", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);

    render(<SplashMark isLooping label="Valence" />).unmount();
    clock.mockReturnValue(9000);
    render(<SplashMark isLooping label="Valence" />);

    expect(startedAt()).toBe(9000);
  });

  it("sets a display name so devtools can identify it", () => {
    expect(SplashMark.displayName).toBe("SplashMark");
  });
});
