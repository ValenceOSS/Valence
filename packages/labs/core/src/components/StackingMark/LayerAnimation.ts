type LayerAnimation = Pick<Animation, 'currentTime' | 'play' | 'playbackRate' | 'playState'> & {
  effect: Pick<AnimationEffect, 'getComputedTiming' | 'updateTiming'> | null;
};

export type { LayerAnimation };
