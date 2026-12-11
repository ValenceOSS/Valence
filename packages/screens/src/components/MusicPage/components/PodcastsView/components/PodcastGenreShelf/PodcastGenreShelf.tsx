import { useInfiniteQuery } from '@tanstack/react-query';
import { Button } from '@ValenceUI/Button';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { PodcastShowShelf } from '@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf';
import { useMusicNavigation } from '@ValenceScreens/music/useMusicNavigation';
import { say } from '@ValenceI18n/say';
import type { PodcastGenreShelfProps } from './PodcastGenreShelf.types';

/**
 * A row of the podcasts listened to most of one category in this server's country, with a way to
 * see the whole of that category's chart. Nothing is drawn until they are read, nor where Apple has
 * none.
 *
 * @param genre - Apple's id for the category.
 * @param label - The category's name.
 */
const PodcastGenreShelf = ({ genre, label }: PodcastGenreShelfProps) => {
  const { open } = useMusicNavigation();
  const top = useInfiniteQuery(podcastQueries.top(genre));

  return (
    <PodcastShowShelf
      heading={label}
      shows={top.data?.pages[0]?.shows ?? []}
      action={
        <Button
          variant="subtle"
          size="none"
          label={say('screens.musicPage.musicHome.seeAllWhat', { what: label })}
          hasTooltip={false}
          className="text-sm"
          onClick={() => {
            open({ kind: 'podcasts', genre });
          }}
        >
          {say('common.seeAll')}
        </Button>
      }
    />
  );
};

PodcastGenreShelf.displayName = 'PodcastGenreShelf';

export { PodcastGenreShelf };
