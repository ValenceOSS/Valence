import { MusicNote } from '@keyline-icons/react-native';
import { useCallback, useMemo, useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { ANothingHere } from '@ValenceMobile/components/ANothingHere/ANothingHere';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { ATrackList } from '@ValenceMobile/components/ATrackList/ATrackList';
import { AWhenDrawn } from '@ValenceMobile/components/AWhenDrawn/AWhenDrawn';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { SegmentedRow } from '@ValenceMobile/components/SegmentedRow/SegmentedRow';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { SongsWanted } from '@ValenceClient/music/SongsWanted';
import type { MusicSongSort } from '@ValenceContracts/schemas/MusicSongs';
import type { TheSongsProps } from './TheSongs.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const NEAR_THE_END = 20;

const SOURCE = { kind: 'tracks', id: null, name: say('common.songs2') } as const;

const SORTS: readonly { id: MusicSongSort; label: string }[] = [
  { id: 'title', label: say('common.aZ') },
  { id: 'artist', label: say('common.artist') },
  { id: 'added', label: say('common.recentlyAdded') },
  { id: 'plays', label: say('phone.audio.mostPlayed') },
];

/**
 * Every song in the music libraries this profile may hear, as one list sorted by title, artist,
 * when it was added or how often it has been played — read a page at a time as it is scrolled, the
 * next page asked for as a row near the end of what is read is drawn, and only the rows near the
 * screen drawn, so a library of tens of thousands opens at once.
 *
 * @param header - What sits above it: the library's head and the audio tab's sections.
 * @param onAlbum - Told to open an album.
 * @param onArtist - Told to open an artist.
 * @param onPlaylist - Told to open a playlist.
 * @param onScrolled - Told whether it has been scrolled from its top.
 */
const TheSongs = ({ header, onAlbum, onArtist, onPlaylist, onScrolled }: TheSongsProps) => {
  const colours = useTheColours();
  const [sort, setSort] = useState<MusicSongSort>('title');
  const wanted: SongsWanted = {
    sort,
    order: sort === 'added' || sort === 'plays' ? 'desc' : 'asc',
    q: '',
    genre: null,
    isLiked: false,
    quality: null,
  };
  const asked = useInfiniteQuery(musicQueries.songs(wanted));
  const tracks = useMemo(
    () => (asked.data?.pages ?? []).flatMap((page) => page.tracks),
    [asked.data],
  );
  const first = asked.data?.pages[0];
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = asked;
  const readMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const head = (
    <>
      {header}
      <SegmentedRow
        label={say('phone.audio.putTheSongsInOrderBy')}
        items={SORTS}
        value={sort}
        onSelect={(id) => {
          setSort(SORTS.find((one) => one.id === id)?.id ?? 'title');
        }}
      />
      {first === undefined ? null : (
        <Words size="small" tone="muted">
          {sayCount('common.count.songs', first.total)} · {formatDuration(first.totalSeconds)}
        </Words>
      )}
      {asked.isPending ? <ASpinner colour={colours.textMuted} /> : null}
      {asked.isError ? (
        <Words tone="danger">{say('phone.audio.theSongsCouldNotBeRead')}</Words>
      ) : null}
      {asked.isSuccess && tracks.length === 0 ? (
        <ANothingHere of={MusicNote} title={say('common.noMusicYet')} />
      ) : null}
    </>
  );

  return (
    <ATrackList
      tracks={tracks}
      source={SOURCE}
      onAlbum={onAlbum}
      onArtist={onArtist}
      onPlaylist={onPlaylist}
      drawnIn={(rows) => (
        <Screen
          scrolls
          isSeeThrough
          {...(onScrolled === undefined ? {} : { onScrolled })}
          rows={{
            ...rows,
            draw: (at) =>
              at === rows.count - NEAR_THE_END ||
              (at === rows.count - 1 && rows.count < NEAR_THE_END) ? (
                <AWhenDrawn key={`more-${rows.count.toString()}`} onDrawn={readMore}>
                  {rows.draw(at)}
                </AWhenDrawn>
              ) : (
                rows.draw(at)
              ),
          }}
          afterRows={isFetchingNextPage ? <ASpinner colour={colours.textMuted} /> : null}
        >
          {head}
        </Screen>
      )}
    />
  );
};

TheSongs.displayName = 'TheSongs';

export { TheSongs };
