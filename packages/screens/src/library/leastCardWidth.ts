import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

const POSTER_WIDTHS: Record<MediaGridSize, number> = { small: 130, medium: 170, large: 220 };

const WIDE_WIDTHS: Record<MediaGridSize, number> = { small: 220, medium: 300, large: 420 };

/**
 * The narrowest a card of a grid may be drawn, which decides how many fit across: a poster's
 * narrower than a wide card's, and each wider as the cards are chosen larger.
 *
 * @param shape - Whether the cards stand as posters or lie wide.
 * @param size - How large the cards were chosen.
 * @returns The width, in pixels.
 */
const leastCardWidth = (shape: 'poster' | 'wide', size: MediaGridSize): number =>
  (shape === 'poster' ? POSTER_WIDTHS : WIDE_WIDTHS)[size];

export { leastCardWidth };
