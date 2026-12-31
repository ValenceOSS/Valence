import type { LayerAnimation } from "@ValenceLabs/core/components/StackingMark/LayerAnimation";

/**
 * Sets a layer that was brought to rest looping again, carrying on from where it stands. One still
 * dropping when it was told to rest has never left its own time, so only its end is taken away and
 * it moves on without a hitch however long the page was busy in between.
 *
 * @param layer - The layer's looping animation.
 */
const loopLayer = (layer: LayerAnimation) => {
  const timing = layer.effect?.getComputedTiming();

  if (typeof timing?.duration !== "number") {
    return;
  }

  const isStillDropping = layer.playState === "running" && layer.playbackRate > 0;

  layer.effect?.updateTiming({ iterationStart: 0, iterations: Infinity });

  if (isStillDropping) {
    return;
  }

  const reached = (timing.progress ?? 0) * timing.duration;

  layer.effect?.updateTiming({ delay: 0 });
  layer.playbackRate = 1;
  layer.currentTime = reached;
  layer.play();
};

export { loopLayer };
