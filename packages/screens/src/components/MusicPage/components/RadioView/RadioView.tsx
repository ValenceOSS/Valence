import { Spinner } from '@ValenceUI/Spinner';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus as PlusIcon, Search as SearchIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { TextField } from '@ValenceUI/TextField';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { StationShelf } from '@ValenceScreens/components/StationShelf/StationShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { AddStationDialog } from './components/AddStationDialog/AddStationDialog';
import { say } from '@ValenceI18n/say';

const EVERY = '';

const GENRES_FOR_THEM = 3;

const TAGS_OFFERED = 40;

const MINE = 'mine';

/**
 * Live radio: the stations this profile keeps — favourites and those played lately — stations of
 * the genres it listens to, and the most listened to and rising stations everywhere, from the open
 * directory Radio Browser. A search, or a genre or another country chosen, shows every station that
 * matches instead. Stations of its own can be added by address or from an M3U or PLS file.
 *
 * It starts in the profile's own country, or else the server's, so the stations nearest to home
 * lead rather than tens of thousands from everywhere; every country is a choice away, and the
 * country chosen can be kept as the profile's own.
 */
const RadioView = () => {
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState(EVERY);
  const [picked, setPicked] = useState<string | null>(null);
  const { preferences, change } = useMusicPreferences();
  const [isAdding, setIsAdding] = useState(false);
  const mine = useQuery(radioQueries.mine());
  const browse = useQuery(radioQueries.browse());
  const played = useQuery(musicQueries.albums('played'));
  const countries = browse.data?.countries ?? [];
  const home =
    countries.find((one) => one.code.toUpperCase() === preferences?.homeCountry)?.code ?? EVERY;
  const country = picked ?? home;
  const isSearching =
    query.trim() !== '' || tag !== EVERY || (country !== EVERY && country !== home);
  const inCountry = country === EVERY ? {} : { country };
  const found = useQuery({
    ...radioQueries.search({
      ...(query.trim() === '' ? {} : { query: query.trim() }),
      ...(tag === EVERY ? {} : { tag }),
      ...(country === EVERY ? {} : { country }),
    }),
    enabled: isSearching,
  });
  const popular = useQuery({
    ...radioQueries.search({ order: 'clickcount', ...inCountry }),
    enabled: !isSearching,
  });
  const rising = useQuery({
    ...radioQueries.search({ order: 'trend', ...inCountry }),
    enabled: !isSearching,
  });
  const theirGenres = useMemo(() => {
    const counted = new Map<string, number>();

    for (const album of played.data ?? []) {
      for (const genre of album.genres) {
        const named = genre.toLowerCase();

        counted.set(named, (counted.get(named) ?? 0) + 1);
      }
    }

    return [...counted]
      .sort((one, other) => other[1] - one[1])
      .slice(0, GENRES_FOR_THEM)
      .map(([genre]) => genre);
  }, [played.data]);
  const forThem = useQuery({
    ...radioQueries.search({ tag: theirGenres[0] ?? '', ...inCountry }),
    enabled: !isSearching && theirGenres.length > 0,
  });
  const tags = browse.data?.tags.slice(0, TAGS_OFFERED) ?? [];
  const countryName = countries.find((one) => one.code === country)?.name;

  return (
    <div className="flex flex-col gap-10 pt-6 pb-12">
      <header className={`flex flex-col gap-4 ${MUSIC_LANES.page}`}>
        <div className="flex items-end justify-between gap-4">
          <h1 className="text-4xl font-bold tracking-tight text-text">
            {say('screens.mixArtwork.station')}
          </h1>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsAdding(true);
            }}
          >
            <Icon of={PlusIcon} size={16} />
            {say('screens.radio.addStation')}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <TextField
            label={say('screens.radio.searchStations')}
            isLabelHidden
            isPill
            type="search"
            icon={<Icon of={SearchIcon} size={16} />}
            placeholder={say('screens.radio.searchStations')}
            value={query}
            onValueChange={setQuery}
            className="min-w-60 flex-1"
          />
          <OptionMenu
            label={say('common.chooseAGenre')}
            triggerShape="button"
            trigger={<>{tag === EVERY ? say('screens.bookLibrary.everyGenre') : tag}</>}
            groups={[
              {
                name: say('common.genre'),
                options: [
                  { id: EVERY, label: say('screens.bookLibrary.everyGenre') },
                  ...tags.map((one) => ({ id: one, label: one })),
                ],
                selectedId: tag,
                onSelect: setTag,
              },
            ]}
          />
          <OptionMenu
            label={say('screens.radio.chooseACountry')}
            triggerShape="button"
            trigger={<>{countryName ?? say('screens.radio.everyCountry')}</>}
            groups={[
              {
                name: say('screens.adminArea.settingsPanel.country'),
                options: [
                  { id: EVERY, label: say('screens.radio.everyCountry') },
                  ...countries.map((one) => ({ id: one.code, label: one.name })),
                ],
                selectedId: country,
                onSelect: setPicked,
              },
              ...(country === EVERY || countryName === undefined
                ? []
                : [
                    {
                      name: say('screens.radio.yourCountry'),
                      options: [
                        {
                          id: MINE,
                          label: say('screens.radio.rememberNameAsMyCountry', {
                            name: countryName,
                          }),
                        },
                      ],
                      selectedIds: preferences?.country === country.toUpperCase() ? [MINE] : [],
                      onToggle: (_id: string, isChosen: boolean) => {
                        void change({ country: isChosen ? country.toUpperCase() : null });
                      },
                    },
                  ]),
            ]}
          />
        </div>
      </header>

      {isSearching ? (
        found.data === undefined && found.isFetching ? (
          <Spinner isPageCentered label={say('screens.radio.searchingStations')} />
        ) : (
          <StationShelf
            heading={say('screens.radio.stationsFound')}
            layout="grid"
            stations={found.data ?? []}
          />
        )
      ) : popular.isPending && mine.isPending ? (
        <Spinner isPageCentered label={say('screens.radio.readingTheStations')} />
      ) : popular.isError && rising.isError ? (
        <CouldNotRead
          said={say('common.theStationsCouldNotBeRead')}
          isTryingAgain={popular.isFetching}
          onTryAgain={() => {
            void popular.refetch();
            void rising.refetch();
          }}
        />
      ) : (
        <>
          <StationShelf
            heading={say('screens.radio.yourFavourites')}
            stations={mine.data?.favourites ?? []}
          />
          <StationShelf
            heading={say('screens.musicPage.musicHome.recentlyPlayed')}
            stations={mine.data?.recent ?? []}
          />
          {theirGenres[0] === undefined ? null : (
            <StationShelf
              heading={say('screens.radio.stationsForGenre', { genre: theirGenres[0] })}
              stations={forThem.data ?? []}
            />
          )}
          <StationShelf heading={say('common.mostListenedTo')} stations={popular.data ?? []} />
          <StationShelf heading={say('common.rising')} stations={rising.data ?? []} />
          <StationShelf heading={say('screens.radio.yourOwn')} stations={mine.data?.own ?? []} />
        </>
      )}

      <AddStationDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
      />
    </div>
  );
};

RadioView.displayName = 'RadioView';

export { RadioView };
