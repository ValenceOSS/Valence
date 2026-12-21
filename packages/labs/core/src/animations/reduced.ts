/** Whether the reader has asked for less motion, which nobody has where there is no way to ask. */
const reduced = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export { reduced };
