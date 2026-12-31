import { describe, expect, it, vi } from "vitest";
import type { LayerAnimation } from "@ValenceLabs/core/components/StackingMark/LayerAnimation";
import { settleLayer } from "@ValenceLabs/core/components/StackingMark/settleLayer";

const TURN = 3200;

const aLayer = (progress: number, currentIteration = 0) => {
  const updateTiming = vi.fn();
  const layer: LayerAnimation = {
    effect: {
      getComputedTiming: () => ({ progress, currentIteration, duration: TURN }),
      updateTiming,
    },
    playbackRate: 1,
    playState: "running",
    currentTime: progress * TURN,
    play: vi.fn(),
  };

  return { layer, updateTiming };
};

describe("settleLayer", () => {
  it("lets a layer still dropping land, and ends it there", () => {
    const { layer, updateTiming } = aLayer(0.05);

    settleLayer(layer);

    expect(updateTiming).toHaveBeenCalledExactlyOnceWith({ iterations: 0.3 });
    expect(layer.playbackRate).toBe(1);
  });

  it("ends one already standing where it stands, in whichever turn it is on", () => {
    const { layer, updateTiming } = aLayer(0.4, 2);

    settleLayer(layer);

    expect(updateTiming).toHaveBeenCalledExactlyOnceWith({ iterations: 2.4 });
  });

  it("brings one lifting away back down the way it left", () => {
    const { layer } = aLayer(0.7);

    settleLayer(layer);

    expect(layer.playbackRate).toBe(-1);
    expect(layer.currentTime).toBeCloseTo(0.4 * TURN);
  });

  it("does not make one already gone wait out the rest of the turn first", () => {
    const { layer } = aLayer(0.99);

    settleLayer(layer);

    expect(layer.currentTime).toBeCloseTo((0.84375 - 0.3) * TURN);
  });
});
