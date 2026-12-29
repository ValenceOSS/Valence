import type { AdminOverview, Monitor } from '@ValenceClient/admin/fetchAdmin';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { t } from '@ValenceI18n/t';

type CacheRow = {
  label: string;
  value: string;
  detail: string;
  bytes: number | null;
  isLibrary?: boolean;
  hint?: string;
};

/**
 * Builds the rows of the disk breakdown, one per kind of thing Valence keeps, each with its size and how
 * many of it there are. Anything not yet counted is shown as still counting rather than as zero —
 * zero is a claim, and the wrong one while a count is in progress.
 *
 * @param cache - What the monitor found on disk, or null while it is still counting.
 * @param artwork - How much artwork has been fetched and kept.
 * @param liveSessions - How many sessions are writing at the moment.
 * @param library - How much the library itself holds, where that has been worked out.
 * @param bookPages - How much the kept pages of books hold, shown only once there are some — most
 *   servers have no books, and a row of nothing on every one of them says nothing.
 * @returns The rows to show.
 */
const cacheRows = (
  cache: Monitor['cache'],
  artwork: AdminOverview['artwork'],
  liveSessions: number,
  library: { bytes: number; itemCount: number } | null,
  bookPages: AdminOverview['bookPages'] = null,
): CacheRow[] => {
  const pending = {
    value: '—',
    detail: t('screens.cacheBreakdown.cacheRows.stillCounting'),
    bytes: null,
  };

  return [
    {
      label: t('common.previewClips'),
      ...(cache === null
        ? pending
        : {
            value: formatBytes(cache.previews.bytes),
            bytes: cache.previews.bytes,
            detail: t('screens.cacheBreakdown.cacheRows.clips', { count: cache.previews.count }),
          }),
    },
    {
      label: t('screens.cacheBreakdown.cacheRows.scrubThumbnails'),
      ...(cache === null
        ? pending
        : {
            value: formatBytes(cache.trickplay.bytes),
            bytes: cache.trickplay.bytes,
            detail: t('screens.cacheBreakdown.cacheRows.sets', { count: cache.trickplay.count }),
          }),
    },
    {
      label: t('screens.cacheBreakdown.cacheRows.transcodeSessions'),
      hint: t('screens.cacheBreakdown.cacheRows.filesThatWillNotPlayOn'),
      ...(cache === null
        ? pending
        : {
            value: formatBytes(cache.sessions.bytes),
            bytes: cache.sessions.bytes,
            detail:
              cache.sessions.count <= liveSessions
                ? t('screens.cacheBreakdown.cacheRows.running', { count: cache.sessions.count })
                : t('screens.cacheBreakdown.cacheRows.leftBehindCount', {
                    count: cache.sessions.count - liveSessions,
                  }),
          }),
    },
    {
      label: t('common.artwork'),
      ...(artwork === null
        ? pending
        : {
            value: formatBytes(artwork.bytes),
            bytes: artwork.bytes,
            detail: t('screens.cacheBreakdown.cacheRows.images', { count: artwork.count }),
          }),
    },
    ...(bookPages === null || bookPages.count === 0
      ? []
      : [
          {
            label: t('screens.cacheBreakdown.cacheRows.bookPages'),
            hint: t('screens.cacheBreakdown.cacheRows.pagesOfBooksAndComicsAre'),
            value: formatBytes(bookPages.bytes),
            bytes: bookPages.bytes,
            detail: t('common.count.pages', { count: bookPages.count }),
          },
        ]),
    {
      label: t('screens.cacheBreakdown.cacheRows.mediaLibrary'),
      isLibrary: true,
      ...(library === null
        ? pending
        : {
            value: formatBytes(library.bytes),
            bytes: library.bytes,
            detail: t('common.count.files', { count: library.itemCount }),
          }),
    },
  ];
};

export { cacheRows };
