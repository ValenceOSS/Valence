import { BOOK_CARD_SIZES } from '@ValenceScreens/components/BookLibrary/BOOK_CARD_SIZES';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

const COVER_TO_WIDTH = 1.5;

const SQUARE_COVER_TO_WIDTH = 1;

const UNDER_A_CARD = 72;

/**
 * How tall a row of a grid of book covers is: a cover at the size chosen, a book's shape or
 * square, and the lines of words beneath it.
 *
 * @param size - How large the covers are drawn.
 * @param shape - Whether the covers stand as a book's do or are square.
 * @returns The row's height, in pixels.
 */
const bookGridRowHeight = (size: MediaGridSize, shape: 'square' | 'poster'): number =>
  BOOK_CARD_SIZES[size].width * (shape === 'square' ? SQUARE_COVER_TO_WIDTH : COVER_TO_WIDTH) +
  UNDER_A_CARD;

export { bookGridRowHeight };
