import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';

const BOOK_CARD_SIZES = {
  small: { width: 120, className: 'w-[120px]' },
  medium: { width: 160, className: 'w-40' },
  large: { width: 210, className: 'w-[210px]' },
} as const satisfies Record<MediaGridSize, { width: number; className: string }>;

export { BOOK_CARD_SIZES };
