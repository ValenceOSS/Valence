import { Podcast } from '@keyline-icons/react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { usePlayEpisode } from '@ValenceClient/podcasts/usePlayEpisode';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { AEpisodeRow } from '@ValenceMobile/components/AEpisodeRow/AEpisodeRow';
import { AMusicTile } from '@ValenceMobile/components/AMusicTile/AMusicTile';
import { AShelf } from '@ValenceMobile/components/AShelf/AShelf';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { PodcastShow } from '@ValenceContracts/schemas/Podcast';
import type { PartOfAudio } from '@ValenceMobile/music/PartOfAudio';
import { say } from '@ValenceI18n/say';

const NEWEST = 8;

const styles = StyleSheet.create({
  part: { gap: 8 },
});

/**
 * The podcasts part of the audio tab: the shows this profile follows, the episodes it is partway
 * through and the newest from its shows — each pressed to play from where it left off — above
 * Apple's top podcasts as tiles for the page to lay out and draw only as they come near, read a page
 * more each time somebody asks for more. A chart Apple did not answer says so and offers to try
 * again, rather than leaving the page empty.
 *
 * @param onPodcast - Told to open a show.
 * @param isWanted - Whether it is the part showing, so the others read nothing until they are.
 * @returns What it draws above its tiles, the tiles, and what comes after them.
 */
const usePodcastsPart = (onPodcast: (showKey: string) => void, isWanted: boolean): PartOfAudio => {
  const colours = useTheColours();
  const playEpisode = usePlayEpisode();
  const mine = useQuery({ ...podcastQueries.mine(), enabled: isWanted });
  const top = useInfiniteQuery({ ...podcastQueries.top(), enabled: isWanted });
  const topShows = (top.data?.pages ?? []).flatMap((page) => page.shows);
  const hasFailed = top.isError || (top.data !== undefined && topShows.length === 0);

  const aShow = (show: PodcastShow, side?: number) => (
    <AMusicTile
      {...(side === undefined ? {} : { side })}
      title={show.title}
      detail={show.author}
      artwork={show.artworkUrl}
      standIn={Podcast}
      onPress={() => {
        onPodcast(show.key);
      }}
    />
  );

  return {
    above: (
      <>
        {mine.isPending && top.isPending ? <ASpinner colour={colours.textMuted} /> : null}

        {(mine.data?.shows ?? []).length === 0 ? null : (
          <AShelf
            title={say('phone.audio.yourShows')}
            items={mine.data?.shows ?? []}
            keyOf={(show) => show.key}
            drawn={(show) => aShow(show)}
          />
        )}

        {(mine.data?.continuing ?? []).length === 0 ? null : (
          <View style={styles.part}>
            <Words size="heading">{say('common.continueListening')}</Words>
            {(mine.data?.continuing ?? []).map((episode) => (
              <AEpisodeRow key={episode.key} episode={episode} namesShow onPlay={playEpisode} />
            ))}
          </View>
        )}

        {(mine.data?.newest ?? []).length === 0 ? null : (
          <View style={styles.part}>
            <Words size="heading">{say('phone.audio.newEpisodes')}</Words>
            {(mine.data?.newest ?? []).slice(0, NEWEST).map((episode) => (
              <AEpisodeRow key={episode.key} episode={episode} namesShow onPlay={playEpisode} />
            ))}
          </View>
        )}

        <Words size="heading">{say('phone.audio.topPodcasts')}</Words>
        {hasFailed ? (
          <>
            <Words tone="muted">{say('phone.audio.theTopPodcastsCouldNotBeRead')}</Words>
            <Button
              tone="quiet"
              isBusy={top.isFetching}
              onPress={() => {
                void top.refetch();
              }}
            >
              {say('common.tryAgain')}
            </Button>
          </>
        ) : null}
      </>
    ),
    tiles: hasFailed
      ? []
      : topShows.map((show) => ({ key: show.key, draw: (side) => aShow(show, side) })),
    below: top.hasNextPage ? (
      <Button
        tone="quiet"
        isBusy={top.isFetchingNextPage}
        onPress={() => {
          void top.fetchNextPage();
        }}
      >
        {say('phone.audio.showMore')}
      </Button>
    ) : null,
  };
};

export { usePodcastsPart };
