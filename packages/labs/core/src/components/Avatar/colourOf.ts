const COLOURS = [
  'var(--color-blurple)',
  'var(--color-coral)',
  'var(--color-mint)',
  'var(--color-peach)',
  'var(--color-periwinkle)',
  'var(--color-lemon)',
  'var(--color-info)',
];

/** A palette colour picked from a name, so the same person or server always gets the same colour without anyone choosing one. */
const colourOf = (name: string): string => {
  let hash = 0;
  for (const letter of name)
    hash = Math.imul(hash ^ (letter.codePointAt(0) ?? 0), 2654435761) >>> 0;
  return COLOURS[hash % COLOURS.length] ?? 'var(--color-stone)';
};

export { colourOf };
