const MODIFIERS = new Set(['⌘', '⌃', '⌥', '⇧']);

/** Splits a shortcut such as "⌘⇧S" into its keys, each modifier symbol on its own and the rest as one key. */
const keysOf = (shortcut: string | readonly string[]): string[] => {
  if (typeof shortcut !== 'string') return [...shortcut];
  const chars = [...shortcut];
  const mods = [];
  while (chars.length > 1 && MODIFIERS.has(chars[0] ?? '')) mods.push(chars.shift() ?? '');
  return [...mods, chars.join('')];
};

export { keysOf };
