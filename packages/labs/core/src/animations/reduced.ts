/** Whether the reader has asked for less motion. */
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export { reduced };
