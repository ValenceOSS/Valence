import { useMemo, useState } from 'react';
import { SpacedTime } from '@ValenceUI/SpacedTime';
import { useIsStuck } from '@ValenceScreens/library/useIsStuck';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  ArrowDownWideNarrow as SortIcon,
  MusicNote as MusicNoteIcon,
  Search as SearchIcon,
  Shuffle as ShuffleIcon,
} from '@keyline-icons/react';
import { Play as PlayFilledIcon } from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { FilterBar } from '@ValenceUI/FilterBar';
import { Icon } from '@ValenceUI/Icon';
import { NothingHere } from '@ValenceUI/NothingHere';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { Spinner } from '@ValenceUI/Spinner';
import { TextField } from '@ValenceUI/TextField';
import { cn } from '@ValenceUI/cn';
import { JOINED_LOOKS } from '@ValenceUI/tokens/joinedLooks';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { MUSIC_SONG_SORTS } from '@ValenceContracts/constants/MUSIC_SONG_SORTS';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { useMusicPlayer } from '@ValenceClient/music/useMusicPlayer';
import { useSettled } from '@ValenceClient/timing/useSettled';
import { TrackList } from '@ValenceScreens/components/TrackList/TrackList';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { useLoadsMoreNearTheEnd } from '@ValenceScreens/scrolling/useLoadsMoreNearTheEnd';
import type { MusicSongSort } from '@ValenceContracts/schemas/MusicSongs';
import type { FilterGroup } from '@ValenceUI/FilterMenu.types';
import type { SongsWanted } from '@ValenceClient/music/SongsWanted';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const SEARCH_SETTLES_MS = 250;

const SOURCE = { kind: 'tracks', id: null, name: say('common.songs2') } as const;

/**
 * Every song in the music libraries this profile may hear, as one list: sorted by title, artist,
 * album, year, when it was added, length or how often it has been played, either way round, and
 * narrowed by what is typed, a genre, liked songs only, or lossless or lossy files. The songs are
 * read a page at a time as the list is scrolled, so a library of tens of thousands opens at once.
 */
const SongsView = () => {
  const { stickRef, isStuck } = useIsStuck();
  const [typed, setTyped] = useState('');
  const [sort, setSort] = useState<MusicSongSort>('title');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const q = useSettled(typed, SEARCH_SETTLES_MS);
  const { player } = useMusicPlayer();
  const genres = useQuery(musicQueries.genres());
  const chosenGenre = [...chosen].find((id) => id.startsWith('genre:'));
  const wanted: SongsWanted = {
    sort,
    order,
    q,
    genre: chosenGenre === undefined ? null : chosenGenre.slice('genre:'.length),
    isLiked: chosen.has('liked'),
    quality: chosen.has('quality:lossless')
      ? 'lossless'
      : chosen.has('quality:lossy')
        ? 'lossy'
        : null,
  };
  const asked = useInfiniteQuery(musicQueries.songs(wanted));
  const tracks = useMemo(
    () => (asked.data?.pages ?? []).flatMap((page) => page.tracks),
    [asked.data],
  );
  const first = asked.data?.pages[0];
  const endRef = useLoadsMoreNearTheEnd(asked.hasNextPage, asked.isFetchingNextPage, () => {
    void asked.fetchNextPage();
  });
  const sortNames: Record<MusicSongSort, string> = {
    title: say('common.title'),
    artist: say('common.artist'),
    album: say('common.album'),
    year: say('common.year'),
    added: say('common.recentlyAdded'),
    length: say('screens.adminArea.titlePage.trackTable.length'),
    plays: say('screens.importWizard.importReportView.plays'),
  };
  const filterGroups: FilterGroup[] = [
    {
      name: say('screens.musicPage.songsView.only'),
      options: [{ id: 'liked', label: say('common.likedSongs2') }],
    },
    {
      name: say('common.quality'),
      isSingle: true,
      options: [
        { id: 'quality:lossless', label: say('common.lossless') },
        { id: 'quality:lossy', label: say('screens.musicPage.songsView.lossy') },
      ],
    },
    ...((genres.data ?? []).length === 0
      ? []
      : [
          {
            name: say('common.genre'),
            isSingle: true,
            options: (genres.data ?? []).map((genre) => ({ id: `genre:${genre}`, label: genre })),
          },
        ]),
  ];

  if (asked.isError) {
    return (
      <CouldNotRead
        said={say('common.theSongsCouldNotBeRead')}
        isTryingAgain={asked.isFetching}
        onTryAgain={() => {
          void asked.refetch();
        }}
      />
    );
  }

  return (
    <article className="flex flex-col">
      <div ref={stickRef} aria-hidden className="h-px" />
      <header
        className={cn(
          'sticky top-0 z-20 mb-2 flex flex-wrap items-center gap-2 bg-[var(--frame-panel)] py-2.5 transition-shadow duration-200',
          isStuck ? 'shadow-[var(--shadow-raised)]' : '',
          MUSIC_LANES.page,
        )}
      >
        <h2 className="flex shrink-0 items-baseline gap-x-2 text-base font-semibold tracking-tight text-text">
          {say('common.songs2')}
          {first === undefined ? null : (
            <span className="hidden text-xs font-normal text-text-muted/70 md:inline">
              {sayCount('common.count.songs', first.total)} ·{' '}
              <SpacedTime time={formatDuration(first.totalSeconds)} />
            </span>
          )}
        </h2>

        <TextField
          label={say('screens.musicPage.songsView.searchTheSongs')}
          isLabelHidden
          isPill
          size="sm"
          value={typed}
          placeholder={say('screens.musicPage.songsView.titleArtistOrAlbum')}
          icon={<Icon of={SearchIcon} size={16} />}
          className="w-full sm:w-56"
          onValueChange={setTyped}
        />

        <FilterBar
          label={say('screens.musicPage.songsView.filterTheSongs')}
          groups={filterGroups}
          selected={chosen}
          onChange={setChosen}
          className="min-w-0 flex-1"
        />

        <div className={cn(JOINED_LOOKS.track, 'shrink-0')}>
          <OptionMenu
            label={say('screens.musicPage.songsView.sortTheSongs')}
            align="end"
            triggerShape="segment"
            trigger={
              <>
                <Icon of={SortIcon} size={16} />
                {sortNames[sort]}
              </>
            }
            groups={[
              {
                name: say('common.order'),
                options: MUSIC_SONG_SORTS.map((one) => ({ id: one, label: sortNames[one] })),
                selectedId: sort,
                onSelect: (id) => {
                  const picked = MUSIC_SONG_SORTS.find((one) => one === id);

                  if (picked !== undefined) {
                    setSort(picked);
                    setOrder(
                      picked === 'added' || picked === 'plays' || picked === 'year'
                        ? 'desc'
                        : 'asc',
                    );
                  }
                },
              },
              {
                name: say('screens.musicPage.songsView.direction'),
                options: [
                  {
                    id: 'asc',
                    label: say('screens.definitionSettingsFields.describeOptionLabel.ascending'),
                  },
                  {
                    id: 'desc',
                    label: say('screens.definitionSettingsFields.describeOptionLabel.descending'),
                  },
                ],
                selectedId: order,
                onSelect: (id) => {
                  setOrder(id === 'desc' ? 'desc' : 'asc');
                },
              },
            ]}
          />
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="confirm"
            size="sm"
            disabled={tracks.length === 0}
            onClick={() => {
              player.play(tracks, 0, { source: SOURCE });
            }}
          >
            <Icon of={PlayFilledIcon} size={16} />
            {say('common.play')}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            label={say('screens.musicPage.songsView.shuffleTheSongs')}
            disabled={tracks.length === 0}
            onClick={() => {
              player.play(tracks, Math.floor(Math.random() * tracks.length), {
                source: SOURCE,
                isShuffled: true,
              });
            }}
          >
            <Icon of={ShuffleIcon} size={18} />
          </Button>
        </div>
      </header>

      <div className={`pb-3 ${MUSIC_LANES.tracks}`}>
        {asked.isPending ? (
          <Spinner isPageCentered label={say('screens.musicPage.songsView.readingTheSongs')} />
        ) : tracks.length === 0 ? (
          <NothingHere
            of={MusicNoteIcon}
            title={say('screens.musicPage.songsView.noSongsMatch')}
            detail={say('screens.musicPage.songsView.tryOtherWordsOrFilters')}
          />
        ) : (
          <>
            <TrackList
              hasHeading
              isAlwaysVirtual
              label={say('common.songs2')}
              tracks={tracks}
              showsArtwork
              showsAlbum
              numbering="position"
              onPlay={(index) => {
                player.play(tracks, index, { source: SOURCE });
              }}
            />
            <div ref={endRef} aria-hidden="true" />
          </>
        )}
      </div>
    </article>
  );
};

SongsView.displayName = 'SongsView';

export { SongsView };
