import { useInfiniteQuery } from "@tanstack/react-query";
import { podcastQueries } from "@ValenceClient/query/podcastQueries";
import { PodcastShowShelf } from "@ValenceScreens/components/PodcastShowShelf/PodcastShowShelf";
import { SeeAllButton } from "@ValenceScreens/components/SeeAllButton/SeeAllButton";
import type { PodcastGenreShelfProps } from "@ValenceScreens/components/MusicPage/components/PodcastsView/components/PodcastGenreShelf/PodcastGenreShelf.types";

/**
 * A row of the podcasts listened to most of one category in this server's country, with a way to
 * see the whole of that category's chart. Nothing is drawn until they are read, nor where Apple has
 * none.
 *
 * @param genre - Apple's id for the category.
 * @param label - The category's name.
 */
const PodcastGenreShelf = ({ genre, label }: PodcastGenreShelfProps) => {
  const top = useInfiniteQuery(podcastQueries.top(genre));

  return (
    <PodcastShowShelf
      heading={label}
      shows={top.data?.pages[0]?.shows ?? []}
      action={<SeeAllButton what={label} view={{ kind: "podcasts", chart: genre }} />}
    />
  );
};

PodcastGenreShelf.displayName = "PodcastGenreShelf";

export { PodcastGenreShelf };
