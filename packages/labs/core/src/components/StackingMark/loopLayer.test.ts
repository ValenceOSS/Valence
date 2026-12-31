import { describe, expect, it, vi } from "vitest";
import type { LayerAnimation } from "@ValenceLabs/core/components/StackingMark/LayerAnimation";
import { loopLayer } from "@ValenceLabs/core/components/StackingMark/loopLayer";

const TURN = 3200;

const aLayer = (playState: AnimationPlayState, playbackRate: number, progress: number) => {
  const updateTiming = vi.fn();
  const play = vi.fn();
  const layer: LayerAnimation = {
    effect: { getComputedTiming: () => ({ progress, duration: TURN }), updateTiming },
    playState,
    playbackRate,
    currentTime: 0,
    play,
  };

  return { layer, updateTiming, play };
};

describe("loopLayer", () => {
  it("leaves one still dropping on its own clock, so it moves on without a hitch", () => {
    const { layer, updateTiming, play } = aLayer("running", 1, 0.05);

    loopLayer(layer);

    expect(updateTiming).toHaveBeenCalledExactlyOnceWith({
      iterationStart: 0,
      iterations: Infinity,
    });
    expect(play).not.toHaveBeenCalled();
  });

  it("plays one at rest on from where it stands", () => {
    const { layer, play } = aLayer("finished", -1, 0.3);

    loopLayer(layer);

    expect(layer.playbackRate).toBe(1);
    expect(layer.currentTime).toBeCloseTo(0.3 * TURN);
    expect(play).toHaveBeenCalledOnce();
  });
});
