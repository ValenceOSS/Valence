import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type * as Motion from "@ValenceClient/shell/useMotion";
import { PlayingBars } from "@ValenceScreens/components/PlayingBars/PlayingBars";

const motion = vi.hoisted(() => ({ motion: "system" }));

vi.mock("@ValenceClient/shell/useMotion", async (original) => {
  const real = await original<typeof Motion>();

  return {
    ...real,
    useMotion: () => ({
      motion: motion.motion,
      choose: vi.fn(),
    }),
  };
});

const barsOf = (container: HTMLElement): HTMLElement[] => [
  ...container.querySelectorAll<HTMLElement>("span[aria-hidden] > span"),
];

afterEach(() => {
  motion.motion = "system";
});

describe("PlayingBars", () => {
  it("stands still halfway up when motion is reduced", () => {
    motion.motion = "reduced";
    const mine = render(<PlayingBars isPlaying />);

    const bars = barsOf(mine.container);

    for (const bar of bars) {
      expect(bar).not.toHaveClass("valence-bars");
      expect(bar.style.transform).toBe("scaleY(0.65)");
    }
  });

  it("animates when motion is full even if OS prefers reduced", () => {
    motion.motion = "full";
    const mine = render(<PlayingBars isPlaying />);

    const bars = barsOf(mine.container);

    for (const bar of bars) {
      expect(bar).toHaveClass("valence-bars");
    }
  });
});
