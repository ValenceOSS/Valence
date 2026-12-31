import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSwell } from "@ValenceLabs/core/components/Slider/useSwell";

let frames: FrameRequestCallback[] = [];
let clock = 0;

beforeEach(() => {
  frames = [];
  clock = 0;
  vi.spyOn(performance, "now").mockImplementation(() => clock);
  vi.stubGlobal("requestAnimationFrame", (run: FrameRequestCallback) => frames.push(run));
  vi.stubGlobal("cancelAnimationFrame", () => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("useSwell", () => {
  it("springs to its target, drawing every frame", () => {
    const draw = vi.fn();
    const { result } = renderHook(() => useSwell(draw));
    act(() => result.current.to(1));
    for (let i = 0; i < 300 && frames.length > 0; i += 1) {
      clock += 16;
      frames.shift()?.(clock);
    }
    expect(result.current.now()).toBe(1);
    expect(draw).toHaveBeenLastCalledWith(1);
  });
});
