import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { GifPicker } from '@ValenceLabs/core/components/GifPicker/GifPicker';
import { gifQueries } from '@ValenceClient/query/gifQueries';
import { useSettledValue } from '@ValenceClient/profiles/useSettledValue';
import { say } from '@ValenceI18n/say';
import type { GifSearchProps } from './GifSearch.types';

const SETTLES_AFTER = 300;

/**
 * Looking through KLIPY for a GIF to use as a picture: its categories first, then what was typed
 * once the typing settles, a page at a time.
 *
 * @param onPick - Told the GIF chosen.
 */
const GifSearch = ({ onPick }: GifSearchProps) => {
  const [query, setQuery] = useState<string | null>(null);
  const settled = useSettledValue(query, SETTLES_AFTER);
  const categories = useQuery(gifQueries.categories());
  const found = useInfiniteQuery({
    ...gifQueries.search(settled ?? ''),
    enabled: settled !== null,
  });
  const gifs = found.data?.pages.flatMap((page) => page.gifs) ?? null;

  return (
    <GifPicker
      query={query}
      onQueryChange={setQuery}
      categories={categories.data?.categories ?? []}
      trendingPreview={categories.data?.categories.at(-1)?.preview}
      gifs={query === null ? null : gifs}
      isLoading={query !== settled || found.isFetching}
      hasFailed={found.isError}
      hasMore={found.hasNextPage}
      onMore={() => {
        void found.fetchNextPage();
      }}
      onPick={(picked) => {
        const gif = gifs?.find((one) => one.id === picked.id);

        if (gif !== undefined) {
          onPick(gif);
        }
      }}
      labels={{
        search: say('screens.faceEditor.gifs.searchKlipy'),
        trending: say('screens.faceEditor.gifs.trending'),
        nothingFound: say('screens.faceEditor.gifs.nothingFound'),
        more: say('common.showMore'),
        unreachable: say('error.gifs.unreachable'),
      }}
    />
  );
};

GifSearch.displayName = 'GifSearch';

export { GifSearch };
