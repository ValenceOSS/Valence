import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

const BOOK_CARD_SIZES = {
  small: { width: 120 },
  medium: { width: 160 },
  large: { width: 210 },
} as const satisfies Record<MediaGridSize, { width: number }>;

export { BOOK_CARD_SIZES };
