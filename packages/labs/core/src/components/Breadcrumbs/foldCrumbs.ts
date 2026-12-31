/** Splits a trail into what stays in view and what folds into a menu, keeping the first crumb and the last ones so the row holds at most `most`. */
const foldCrumbs = <T>(
  crumbs: readonly T[],
  most: number,
): { lead: T[]; folded: T[]; tail: T[] } => {
  if (crumbs.length <= most || most < 3) return { lead: [], folded: [], tail: [...crumbs] };
  const tailCount = most - 2;
  return {
    lead: crumbs.slice(0, 1),
    folded: crumbs.slice(1, crumbs.length - tailCount),
    tail: crumbs.slice(crumbs.length - tailCount),
  };
};

export { foldCrumbs };
