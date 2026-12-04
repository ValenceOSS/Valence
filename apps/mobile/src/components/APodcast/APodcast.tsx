import { Check, Plus, Podcast } from '@keyline-icons/react-native';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { followPodcast } from '@ValenceClient/podcasts/fetchPodcasts';
import { usePlayEpisode } from '@ValenceClient/podcasts/usePlayEpisode';
import { podcastQueries } from '@ValenceClient/query/podcastQueries';
import { AEpisodeRow } from '@ValenceMobile/components/AEpisodeRow/AEpisodeRow';
import { AMusicHead } from '@ValenceMobile/components/AMusicHead/AMusicHead';
import { AMusicScreen } from '@ValenceMobile/components/AMusicScreen/AMusicScreen';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { APodcastProps } from './APodcast.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A podcast's page, laid out as an album's is: its artwork, who makes it and how many episodes it
 * has, a button to follow it, and every episode newest first, each pressed to play from where this
 * profile left off. Play starts the newest episode not yet finished; shuffle any of them.
 *
 * @param showKey - The show.
 * @param onBack - Told to go back.
 */
const APodcast = ({ showKey, onBack }: APodcastProps) => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const playEpisode = usePlayEpisode();
  const read = useQuery(podcastQueries.show(showKey));
  const [following, setFollowing] = useState<boolean | null>(null);

  if (read.isPending) {
    return (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  if (read.data === undefined) {
    return (
      <Screen centres onBack={onBack}>
        <ANothingHere of={Podcast} title={say('phone.audio.thatPodcastCouldNotBeRead')} />
      </Screen>
    );
  }

  const { show, episodes } = read.data;
  const isFollowed = following ?? show.isFollowed;
  const next = episodes.find((episode) => !episode.isFinished) ?? episodes[0];

  return (
    <AMusicScreen
      title={show.title}
      artwork={show.artworkUrl}
      standIn={Podcast}
      onBack={onBack}
      rows={{
        count: episodes.length,
        keyOf: (at) => episodes[at]?.key ?? at.toString(),
        draw: (at) => {
          const episode = episodes[at];

          return episode === undefined ? null : (
            <AEpisodeRow episode={episode} namesShow={false} onPlay={playEpisode} />
          );
        },
      }}
    >
      <AMusicHead
        kind={say('phone.audio.podcast')}
        detail={[show.author, sayCount('phone.audio.count.episodes', episodes.length)]
          .filter((part) => part !== null)
          .join(' · ')}
        canPlay={next !== undefined}
        onPlay={() => {
          if (next !== undefined) {
            playEpisode(next);
          }
        }}
        onShuffle={() => {
          const any = episodes[Math.floor(Math.random() * episodes.length)];

          if (any !== undefined) {
            playEpisode(any);
          }
        }}
      >
        <Button
          tone="quiet"
          icon={isFollowed ? Check : Plus}
          onPress={() => {
            const wanted = !isFollowed;

            setFollowing(wanted);
            void followPodcast(show.key, wanted).then((agreed) => {
              if (!agreed) {
                setFollowing(!wanted);
              }

              void cache.invalidateQueries({ queryKey: podcastQueries.key });
            });
          }}
        >
          {isFollowed ? say('phone.audio.following') : say('phone.audio.follow')}
        </Button>
      </AMusicHead>
    </AMusicScreen>
  );
};

APodcast.displayName = 'APodcast';

export { APodcast };
