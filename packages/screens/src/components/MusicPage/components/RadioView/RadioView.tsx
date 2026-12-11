import { Spinner } from '@ValenceUI/Spinner';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Globe as GlobeIcon,
  Plus as PlusIcon,
  Search as SearchIcon,
  Tag as TagIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { TextField } from '@ValenceUI/TextField';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { radioQueries } from '@ValenceClient/query/radioQueries';
import { useMusicPreferences } from '@ValenceClient/music/useMusicPreferences';
import { StationShelf } from '@ValenceScreens/components/StationShelf/StationShelf';
import { MUSIC_LANES } from '@ValenceScreens/music/musicLanes';
import { regionName } from '@ValenceScreens/live/regionName';
import { cn } from '@ValenceUI/cn';
import { JOINED_LOOKS } from '@ValenceUI/tokens/joinedLooks';
import { AddStationDialog } from './components/AddStationDialog/AddStationDialog';
import { say } from '@ValenceI18n/say';

const EVERY = '';

const GENRES_FOR_THEM = 3;

const TAGS_OFFERED = 40;

const MINE = 'mine';

/**
 * A station directory's genre tag as it is shown: the directory writes every tag in lower case, so
 * its first letter is raised to sit beside the rest of the page.
 *
 * @param tag - The tag, such as "indie rock".
 * @returns How it is shown, such as "Indie rock".
 */
const genreLabel = (tag: string): string => tag.charAt(0).toLocaleUpperCase() + tag.slice(1);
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
    const counted = new Map<string, { name: string; times: number }>();

    for (const album of played.data ?? []) {
      for (const genre of album.genres) {
        const tag = genre.toLowerCase();

        counted.set(tag, {
          name: counted.get(tag)?.name ?? genre,
          times: (counted.get(tag)?.times ?? 0) + 1,
        });
      }
    }

    return [...counted]
      .sort((one, other) => other[1].times - one[1].times)
      .slice(0, GENRES_FOR_THEM)
      .map(([tag, { name }]) => ({ tag, name }));
  }, [played.data]);
  const forThem = useQuery({
    ...radioQueries.search({ tag: theirGenres[0]?.tag ?? '', ...inCountry }),
    enabled: !isSearching && theirGenres.length > 0,
  });
  const tags = browse.data?.tags.slice(0, TAGS_OFFERED) ?? [];
  const countryName =
    country === EVERY || !countries.some((one) => one.code === country)
      ? undefined
      : regionName(country.toUpperCase());

  return (
    <div className="flex flex-col gap-10 pt-6 pb-12">
      <header className={`flex flex-col gap-4 ${MUSIC_LANES.page}`}>
        <h1 className="text-4xl font-bold tracking-tight text-text">
          {say('screens.mixArtwork.station')}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <TextField
            label={say('screens.radio.searchStations')}
            isLabelHidden
            isPill
            type="search"
            size="md"
            icon={<Icon of={SearchIcon} size={16} />}
            placeholder={say('screens.radio.searchStations')}
            value={query}
            onValueChange={setQuery}
            className="w-full sm:w-auto sm:min-w-0 sm:max-w-80 sm:flex-[1_1_14rem]"
          />

          <div className={cn(JOINED_LOOKS.track, 'min-w-0 shrink')}>
            <OptionMenu
              label={say('common.chooseAGenre')}
              triggerShape="segment"
              align="start"
              trigger={
                <>
                  <Icon of={TagIcon} size={16} />
                  {tag === EVERY ? say('screens.bookLibrary.everyGenre') : genreLabel(tag)}
                </>
              }
              groups={[
                {
                  name: say('common.genre'),
                  options: [
                    { id: EVERY, label: say('screens.bookLibrary.everyGenre') },
                    ...tags.map((one) => ({ id: one, label: genreLabel(one) })),
                  ],
                  selectedId: tag,
                  onSelect: setTag,
                },
              ]}
            />
            <OptionMenu
              label={say('screens.radio.chooseACountry')}
              triggerShape="segment"
              align="start"
              trigger={
                <>
                  <Icon of={GlobeIcon} size={16} />
                  {countryName ?? say('screens.radio.everyCountry')}
                </>
              }
              groups={[
                {
                  name: say('screens.adminArea.settingsPanel.country'),
                  options: [
                    { id: EVERY, label: say('screens.radio.everyCountry') },
                    ...countries
                      .map((one) => ({ id: one.code, label: regionName(one.code.toUpperCase()) }))
                      .sort((one, other) => one.label.localeCompare(other.label)),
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

          <Button
            variant="secondary"
            size="md"
            className="ms-auto shrink-0"
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {say('screens.radio.addStation')}
            <Icon of={PlusIcon} size={16} />
          </Button>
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
              heading={say('screens.radio.stationsForGenre', { genre: theirGenres[0].name })}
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
