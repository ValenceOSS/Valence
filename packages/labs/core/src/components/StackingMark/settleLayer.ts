import type { LayerAnimation } from "@ValenceLabs/core/components/StackingMark/LayerAnimation";

const STANDS_AT = 0.3;

const LIFTS_FROM = 0.5;

const LIFTED_BY = 0.84375;

/**
 * Brings a looping layer to rest on the stack from wherever it has got to, without starting it
 * again: one still dropping lands and stays, one standing stays, and one lifting away or gone comes
 * back down the way it left.
 *
 * @param layer - The layer's looping animation.
 */
const settleLayer = (layer: LayerAnimation) => {
  const timing = layer.effect?.getComputedTiming();
  const progress = timing?.progress ?? 0;

  if (typeof timing?.duration !== "number") {
    return;
  }

  if (progress <= LIFTS_FROM) {
    layer.effect?.updateTiming({
      iterations: (timing.currentIteration ?? 0) + Math.max(progress, STANDS_AT),
    });

    return;
  }

  layer.effect?.updateTiming({ delay: 0, iterationStart: STANDS_AT, iterations: 1 - STANDS_AT });
  layer.playbackRate = -1;
  layer.currentTime = (Math.min(progress, LIFTED_BY) - STANDS_AT) * timing.duration;
};

export { settleLayer };
