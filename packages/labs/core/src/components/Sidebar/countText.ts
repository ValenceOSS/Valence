const MOST_SHOWN = 99;

/** Writes a count for a badge, capping it at 99+ so the badge keeps its size. */
const countText = (count: number) => (count > MOST_SHOWN ? `${MOST_SHOWN}+` : String(count));

export { countText };
