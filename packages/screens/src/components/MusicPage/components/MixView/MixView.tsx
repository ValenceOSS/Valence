import { sourceOfMix } from '@ValenceScreens/music/sourceOfMix';
import { useEffect, useRef, useState } from 'react';
import { Plus as PlusIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { PLAY_ON_ARTWORK } from '@ValenceScreens/music/PLAY_ON_ARTWORK';
import { MixAlbumsDialog } from './components/MixAlbumsDialog/MixAlbumsDialog';
import type { MixAlbum } from './components/MixAlbumsDialog/MixAlbumsDialog.types';
import { PlayAndShuffle } from '@ValenceScreens/components/MusicPage/components/PlayAndShuffle/PlayAndShuffle';
import { useQuery } from '@tanstack/react-query';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Skeleton } from '@ValenceUI/Skeleton';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { albumArtworkUrl } from '@ValenceClient/music/fetchMusic';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useLightTheMusic } from '@ValenceScreens/music/useLightTheMusic';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { MixArtwork } from '@ValenceScreens/components/MixArtwork/MixArtwork';
import { MusicHeader } from '@ValenceScreens/components/MusicHeader/MusicHeader';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { MissingSongDialog } from '@ValenceScreens/components/MissingSongDialog/MissingSongDialog';
import { useMayRequestMusic } from '@ValenceClient/requests/useMayRequestMusic';
import type { PlaylistMissingSong } from '@ValenceContracts/schemas/Playlist';
import type { TrackListMissingSong } from '@ValenceScreens/components/TrackList/TrackList.types';
import type { MixViewProps } from './MixView.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * One of the mixes Valence made for this profile today, drawn as a playlist is: a cover of the
 * albums in it, what it is, and its songs to play in order or shuffled. A song it holds that the
 * library does not have yet stands in its place, muted, and opens the page for asking for it.
 *
 * Where it holds songs the library does not have and this profile may ask for them, a button asks for
 * them beside Play, and is in Play's place where none of it can be played yet.
 *
 * @param mixId - Which mix.
 * @param isRequestingMissing - Whether to start asking for its missing songs as it opens, as its
 *   tile's request button does.
 */
const MixView = ({ mixId, isRequestingMissing = false }: MixViewProps) => {
  const asked = useQuery(musicQueries.mix(mixId));
  const { player } = useMusicPlayer();
  const mix = asked.data;
  const tracks = mix?.tracks ?? [];
  const covers = mix?.coverAlbumIds ?? [];
  const mayRequestMusic = useMayRequestMusic();
  const [askingAbout, setAskingAbout] = useState<PlaylistMissingSong | null>(null);
  const [isChoosingAlbum, setIsChoosingAlbum] = useState(false);
  const missing: TrackListMissingSong[] = (mix?.suggested ?? []).map((song, at) => ({
    key: `${song.artist}-${song.title}-${at.toString()}`,
    before: song.before,
    title: song.title,
    artist: song.artist,
    album: song.album,
    coverUrl: song.coverUrl,
    ...(mayRequestMusic
      ? {
          onChoose: () => {
            setAskingAbout({
              title: song.title,
              artist: song.artist,
              album: song.album,
              releaseId: null,
            });
          },
        }
      : {}),
  }));
  const albums: MixAlbum[] = [
    ...new Map(
      (mix?.suggested ?? []).flatMap((song) =>
        song.album === null
          ? []
          : [
              [
                `${song.artist}\n${song.album}`,
                {
                  key: `${song.artist}\n${song.album}`,
                  album: song.album,
                  artist: song.artist,
                  coverUrl: song.coverUrl,
                  song: {
                    title: song.title,
                    artist: song.artist,
                    album: song.album,
                    releaseId: null,
                  },
                },
              ] as const,
            ],
      ),
    ).values(),
  ];
  const isOnlyAsked = tracks.length === 0 && albums.length > 0 && mayRequestMusic;
  const mayAskForMissing = albums.length > 0 && mayRequestMusic;
  const hasStartedAsking = useRef(false);

  const askForMissing = () => {
    const [only] = albums;

    if (albums.length === 1 && only !== undefined) {
      setAskingAbout(only.song);
    } else {
      setIsChoosingAlbum(true);
    }
  };

  useEffect(() => {
    if (isRequestingMissing && mayAskForMissing && !hasStartedAsking.current) {
      hasStartedAsking.current = true;
      askForMissing();
    }
  });
  const title = mix?.title ?? '';
  const source = sourceOfMix({ id: mixId, kind: mix?.kind ?? 'daily', title });
  const total = tracks.reduce((sum, track) => sum + track.durationSeconds, 0);

  const heading =
    covers[0] === undefined ? (mix?.coverUrls[0] ?? null) : albumArtworkUrl(covers[0]);

  useLightTheMusic(heading);

  if (asked.isError) {
    return (
      <CouldNotRead
        said={say('error.music.thereIsNoSuchMixToday')}
        isTryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  return (
    <article className="flex flex-col">
      <MusicHeader
        eyebrow={say('common.mixByValence')}
        title={title}
        backdrop={heading}
        artwork={
          mix === undefined ? undefined : (
            <MixArtwork mix={mix} number={Number(mixId.replace('daily-', '')) || 1} />
          )
        }
        details={
          <span>
            {mix?.detail} · {sayCount('common.count.songs', tracks.length)} ·{' '}
            {formatDuration(total)}
            {missing.length === 0
              ? null
              : ` · ${sayCount('common.count.songsNotInYourLibrary', missing.length)}`}
          </span>
        }
        actions={
          isOnlyAsked ? (
            <Button
              variant="confirm"
              size="none"
              data-music-play
              className={PLAY_ON_ARTWORK}
              onClick={askForMissing}
            >
              <Icon of={PlusIcon} size={20} />
              {say('common.request')}
            </Button>
          ) : (
            <>
              <PlayAndShuffle
                tracks={tracks}
                source={source}
                playLabel={say('common.play')}
                shuffleLabel={say('common.shuffle')}
              />
              {mayAskForMissing ? (
                <Button
                  variant="ghost"
                  size="md"
                  isIconOnly
                  label={say('screens.musicPage.mixView.requestTheMissingSongs')}
                  onClick={askForMissing}
                >
                  <Icon of={PlusIcon} size={22} />
                </Button>
              ) : null}
            </>
          )
        }
      />

      <div className={`pb-10 ${MUSIC_LANES.tracks}`}>
        {asked.isPending ? (
          <Skeleton label={say('common.madeForYou')} className="h-40 w-full" />
        ) : (
          <TrackList
            hasHeading
            label={title}
            tracks={tracks}
            showsArtwork
            missing={missing}
            onPlay={(index) => {
              player.play(tracks, index, { source });
            }}
          />
        )}
      </div>

      <MixAlbumsDialog
        albums={albums}
        isOpen={isChoosingAlbum}
        onClose={() => {
          setIsChoosingAlbum(false);
        }}
        onChoose={(song) => {
          setIsChoosingAlbum(false);
          setAskingAbout(song);
        }}
      />

      <MissingSongDialog
        song={askingAbout}
        onClose={() => {
          setAskingAbout(null);
        }}
      />
    </article>
  );
};

MixView.displayName = 'MixView';

export { MixView };
