import { PlayAndShuffle } from '@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle';
import { SpacedTime } from '@ValenceLabs/core/components/SpacedTime/SpacedTime';
import { useQuery } from '@tanstack/react-query';
import { Heart as HeartIcon } from '@keyline-icons/react';
import { Heart as HeartFilledIcon } from '@keyline-icons/react/fill';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Skeleton } from '@ValenceLabs/core/components/Skeleton/Skeleton';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { PlaylistCover } from '@ValenceScreens/components/PlaylistCover/PlaylistCover';
import { coverAlbumsOf } from '@ValenceClient/music/coverAlbumsOf';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { DownloadToListen } from '@ValenceScreens/components/DownloadToListen/DownloadToListen';

const SOURCE = { kind: 'liked', id: null, name: say('common.likedSongs2') } as const;
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';

import { say } from '@ValenceI18n/say';

import { sayCount } from '@ValenceI18n/sayCount';

/**
 * Every song this profile has liked, newest first — a playlist nobody has to make, kept by pressing
 * the heart beside a song anywhere.
 */
const LikedView = () => {
  const asked = useQuery(musicQueries.liked());
  const { player } = useMusicPlayer();
  const tracks = asked.data ?? [];
  const covers = coverAlbumsOf(tracks);

  const heading = covers[0] === undefined ? null : albumArtworkUrl(covers[0]);

  useLightTheMusic(heading);
  const total = tracks.reduce((sum, track) => sum + track.durationSeconds, 0);

  if (asked.isError) {
    return (
      <ErrorState
        title={say('screens.musicPage.likedView.yourLikedSongsCouldNotBeRead')}
        tryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={say('common.playlist')}
        title={say('common.likedSongs2')}
        backdrop={heading}
        artwork={
          <PlaylistCover
            name={say('common.likedSongs2')}
            albumIds={covers}
            standIn={HeartFilledIcon}
            iconSize={72}
            className="w-full"
          />
        }
        details={
          <span>
            {sayCount('common.count.songs', tracks.length)} ·{' '}
            <SpacedTime time={formatDuration(total)} />
          </span>
        }
        actions={
          <>
            <PlayAndShuffle
              tracks={tracks}
              source={SOURCE}
              playLabel={say('screens.musicPage.likedView.playLikedSongs')}
              shuffleLabel={say('screens.musicPage.likedView.shuffleLikedSongs')}
            />
            {tracks.length === 0 ? null : (
              <DownloadToListen
                kind="liked"
                id="liked"
                title={say('common.likedSongs')}
                tracks={tracks}
                toKeep={(quality) => ({ kind: 'liked', tracks, quality })}
              />
            )}
          </>
        }
      />

      <div className={`pb-3 ${MUSIC_LANES.tracks}`}>
        {asked.isPending ? (
          <Skeleton
            label={say('screens.musicPage.likedView.readingYourLikedSongs')}
            className="h-40 w-full"
          />
        ) : tracks.length === 0 ? (
          <EmptyState
            icon={HeartIcon}
            title={say('screens.musicPage.likedView.songsYouLikeWillBeHere')}
            detail={say('screens.musicPage.likedView.pressTheHeartBesideAnySong')}
          />
        ) : (
          <TrackList
            hasHeading
            label={say('common.likedSongs2')}
            tracks={tracks}
            showsArtwork
            onPlay={(index) => {
              player.play(tracks, index, { source: SOURCE });
            }}
          />
        )}
      </div>
    </article>
  );
};

LikedView.displayName = 'LikedView';

export { LikedView };
