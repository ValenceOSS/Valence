const SHADES = [
  'bg-accent',
  'bg-[color-mix(in_oklab,var(--color-accent)_70%,var(--home-card))]',
  'bg-[color-mix(in_oklab,var(--color-accent)_45%,var(--home-card))]',
  'bg-[color-mix(in_oklab,var(--color-accent)_25%,var(--home-card))]',
] as const;

const REST = 'bg-[color-mix(in_oklab,var(--color-text)_16%,transparent)]';

/**
 * Picks the colour of the answer at a rank: the accent for the largest, fading towards the card
 * for the next three, and one muted colour for the rest.
 *
 * @param at - The answer's rank, from nought.
 * @returns The class that colours it.
 */
const shadeAt = (at: number): string => SHADES[at] ?? REST;

export { shadeAt };
