import { describe, expect, it } from "vitest";
import type { CreditFrame } from "@ValenceServer/transcoder/TranscoderClient";
import { splitAtScenes } from "@ValenceServer/chapters/splitAtScenes";

const frame = (seconds: number, bright: number, blackPercent = 0): CreditFrame => ({
  seconds,
  blackPercent,
  yMin: 0,
  yLow: bright / 2,
  yHigh: bright,
  yMax: 255,
  saturation: 20,
});

const film = (length: number, change: (seconds: number) => CreditFrame) =>
  Array.from({ length: Math.floor(length / 5) }, (_, at) => change(at * 5));

describe("splitAtScenes", () => {
  it("starts a chapter at the change of scene nearest each point", () => {
    const frames = film(1200, (seconds) =>
      frame(seconds, seconds < 390 ? 80 : seconds < 805 ? 200 : 60),
    );

    expect(splitAtScenes(frames, 1200)).toEqual([
      { title: null, startSeconds: 0, endSeconds: 390 },
      { title: null, startSeconds: 390, endSeconds: 805 },
      { title: null, startSeconds: 805, endSeconds: 1200 },
    ]);
  });

  it("prefers coming out of black to a sharper change", () => {
    const frames = film(720, (seconds) =>
      seconds === 380 ? frame(seconds, 0, 100) : frame(seconds, seconds < 340 ? 40 : 240),
    );

    expect(splitAtScenes(frames, 720).map((chapter) => chapter.startSeconds)).toEqual([0, 385]);
  });

  it("leaves a short one whole, and one whose frames were not read", () => {
    expect(
      splitAtScenes(
        film(300, (seconds) => frame(seconds, 80)),
        300,
      ),
    ).toEqual([]);
    expect(splitAtScenes([], 7200)).toEqual([]);
  });
});
