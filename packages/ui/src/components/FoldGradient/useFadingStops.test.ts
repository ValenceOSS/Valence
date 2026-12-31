import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFadingStops } from "@ValenceUI/useFadingStops";
import type { Stop } from "@ValenceUI/useFadingStops";

const RED: Stop = [1, 0, 0, 1];

const BLUE: Stop = [0, 0, 1, 1];

describe("useFadingStops", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("pads the stops out to five, repeating the last", () => {
    const { result } = renderHook(() => useFadingStops([RED, BLUE], 700, false));

    expect(result.current).toEqual([RED, BLUE, BLUE, BLUE, BLUE]);
  });

  it("fades from the stops it showed to the new ones", () => {
    const { result, rerender } = renderHook(({ stops }) => useFadingStops(stops, 700, false), {
      initialProps: { stops: [RED] },
    });

    rerender({ stops: [BLUE] });

    expect(result.current[0]).toEqual(RED);

    act(() => {
      vi.advanceTimersByTime(350);
    });

    const halfway = result.current[0] ?? RED;

    expect(halfway[0]).toBeGreaterThan(0);
    expect(halfway[0]).toBeLessThan(1);

    act(() => {
      vi.advanceTimersByTime(700);
    });

    expect(result.current[0]).toEqual(BLUE);
  });

  it("moves straight to the new stops for whoever asked for stillness", () => {
    const { result, rerender } = renderHook(({ stops }) => useFadingStops(stops, 700, true), {
      initialProps: { stops: [RED] },
    });

    rerender({ stops: [BLUE] });

    expect(result.current[0]).toEqual(BLUE);
  });
});
