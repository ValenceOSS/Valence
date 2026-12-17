const GIVE = 120;
const STIFFNESS = 0.55;

/** Lets a width pass its limits only grudgingly, giving less the further it's pulled, the way an edge stretches before it springs back. */
const rubberBand = (pulled: number, min: number, max: number): number => {
  const stretch = (past: number) => (1 - 1 / ((past * STIFFNESS) / GIVE + 1)) * GIVE;
  if (pulled > max) return max + stretch(pulled - max);
  if (pulled < min) return min - stretch(min - pulled);
  return pulled;
};

export { rubberBand };
