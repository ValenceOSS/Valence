import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runSpring } from "@ValenceLabs/core/components/Resizable/runSpring";

let frames: FrameRequestCallback[] = [];
let clock = 0;

beforeEach(() => {
  frames = [];
  clock = 0;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => frames.push(run));
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const play = () => {
  for (let i = 0; i < 400 && frames.length > 0; i += 1) {
    const next = frames.shift();
    clock += 16;
    next?.(clock);
  }
};

describe("runSpring", () => {
  it("moves to its target and says it rested", async () => {
    const seen: number[] = [];
    const run = runSpring(0, 100, { stiffness: 300, damping: 30 }, (v) => seen.push(v));
    play();
    expect(seen.at(-1)).toBe(100);
    expect(await run.done).toBe(true);
  });

  it("says it did not rest when stopped", async () => {
    const run = runSpring(0, 100, { stiffness: 300, damping: 30, mass: 2 }, () => undefined, 50);
    run.stop();
    expect(await run.done).toBe(false);
  });
});
