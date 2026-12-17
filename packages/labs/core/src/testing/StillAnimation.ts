class StillAnimation extends EventTarget implements Animation {
  currentTime: CSSNumberish | null = null;
  effect: AnimationEffect | null = null;
  finished: Promise<Animation> = Promise.resolve(this);
  id = '';
  oncancel: ((this: Animation, ev: AnimationPlaybackEvent) => void) | null = null;
  onfinish: ((this: Animation, ev: AnimationPlaybackEvent) => void) | null = null;
  onremove: ((this: Animation, ev: AnimationPlaybackEvent) => void) | null = null;
  overallProgress: number | null = null;
  pending = false;
  playState: AnimationPlayState = 'finished';
  playbackRate = 1;
  ready: Promise<Animation> = Promise.resolve(this);
  replaceState: AnimationReplaceState = 'active';
  startTime: CSSNumberish | null = null;
  timeline: AnimationTimeline | null = null;
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions | number | undefined;

  constructor(keyframes: Keyframe[] = [], options?: KeyframeAnimationOptions | number) {
    super();
    this.keyframes = keyframes;
    this.options = options;
  }

  cancel(): void {
    this.playState = 'idle';
  }

  commitStyles(): void {
    return undefined;
  }

  finish(): void {
    this.playState = 'finished';
  }

  pause(): void {
    this.playState = 'paused';
  }

  persist(): void {
    return undefined;
  }

  play(): void {
    this.playState = 'running';
  }

  reverse(): void {
    return undefined;
  }

  updatePlaybackRate(rate: number): void {
    this.playbackRate = rate;
  }
}

export { StillAnimation };
