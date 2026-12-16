import type { ScreenTimeKind } from '@ValenceContracts/schemas/ScreenTime';

const SECONDS_COLUMN_OF = {
  video: 'videoSeconds',
  music: 'musicSeconds',
  books: 'booksSeconds',
  reading: 'readingSeconds',
} as const satisfies Record<ScreenTimeKind, string>;

export { SECONDS_COLUMN_OF };
