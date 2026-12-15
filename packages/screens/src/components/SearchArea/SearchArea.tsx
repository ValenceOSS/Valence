import { FormattedNumber } from '@ValenceUI/FormattedNumber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { TextField } from '@ValenceUI/TextField';
import { Spinner } from '@ValenceUI/Spinner';
import { revealTransition } from '@ValenceUI/animations/reveal';
import { stepSlide } from '@ValenceUI/animations/stepSlide';
import { riseDelay } from '@ValenceUI/animations/riseDelay';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { ScrollFade } from '@ValenceUI/ScrollFade';
import { cn } from '@ValenceUI/cn';
import { useQuery } from '@tanstack/react-query';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { CastGrid } from '@ValenceScreens/components/CastGrid/CastGrid';
import { collapseToShows } from '@ValenceCore/functions/collapseToShows';
import { useOriginOf } from '@ValenceClient/linking/useOriginOf';
import { groupCopies } from '@ValenceScreens/library/groupCopies';
import { MediaGrid } from '@ValenceScreens/components/MediaGrid/MediaGrid';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import { useLibraryFilters } from '@ValenceClient/library/useLibraryFilters';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import type { SearchAreaProps, SearchKind } from './SearchArea.types';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { musicQueries } from '@ValenceClient/query/musicQueries';
import { AlbumShelf } from '@ValenceScreens/components/AlbumShelf/AlbumShelf';
import { ArtistShelf } from '@ValenceScreens/components/ArtistShelf/ArtistShelf';
import { BookRow } from '@ValenceScreens/components/BookRow/BookRow';
import { RequestableResults } from './components/RequestableResults/RequestableResults';
import { useDiscoverSearch } from '@ValenceClient/requests/useDiscoverSearch';
import type { DiscoverKind } from '@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults.types';
import { ResultsSection } from './components/ResultsSection/ResultsSection';
import { SearchSkeletons } from './components/SearchSkeletons/SearchSkeletons';
import { AppliedFilters } from '@ValenceUI/AppliedFilters';
import { FilterSplit } from '@ValenceUI/FilterSplit';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { Sentence } from '@ValenceScreens/components/Sentence/Sentence';

const SETTLE_MILLISECONDS = 250;

const isAProgramme = (media: MediaSummary): boolean =>
  media.seriesTitle !== null && media.seriesTitle !== undefined;

const PAGE_SIZE = 60;

const KINDS: { id: SearchKind; label: string }[] = [
  { id: 'everything', label: say('common.everything') },
  { id: 'films', label: say('common.films') },
  { id: 'shows', label: say('common.shows') },
  { id: 'books', label: say('common.books') },
  { id: 'audiobooks', label: say('screens.adminArea.cataloguePanel.audiobooks') },
  { id: 'music', label: say('common.music') },
  { id: 'people', label: say('common.people') },
];

const EVERY_KIND = ['films', 'shows', 'books', 'audiobooks', 'music'] as const;

const LANE = 'px-4 sm:px-6';

const REQUESTABLE: Record<SearchKind, ReadonlySet<DiscoverKind> | null | undefined> = {
  everything: undefined,
  films: new Set(['films']),
  shows: new Set(['shows']),
  books: new Set(['books']),
  audiobooks: new Set(['books']),
  music: new Set(['artists']),
  people: null,
};

/**
 * Searching the libraries, and narrowing them, across the full width of the sheet it stands in: the
 * field and the kinds of thing to look for at the top, and what was found beneath, held in the shape
 * of each kind while it is still on its way. A field on its own answers "what is this called", and
 * most of the time somebody is asking something looser — a kind of thing, a decade, an evening's
 * worth of something. Both are asked of the server rather than of the page, since a library is
 * longer than one page of it.
 *
 * @param search - What is in the search box.
 * @param onSearchChange - Told what was typed.
 * @param filters - Every filter chosen, such as `genre:Drama` or `decade:1990`.
 * @param onFiltersChange - Told every filter chosen once one changes.
 * @param onPlay - Told to start something, and where from.
 * @param onInspect - Told to open the page about something.
 * @param onItemsLoaded - Told what it found, so an address naming an item can be resolved.
 * @param watchedFractionFor - How far through each item this viewer is.
 * @param resumeFor - Where they left each item.
 * @param isKept - Whether each item is kept.
 * @param onToggleKept - Told to keep something, or stop.
 * @param onOpenBook - Told which book was chosen, where books are searched too.
 * @param onAsk - Told which title not in the library was chosen, where somebody may ask for one.
 * @param onSeeAllRequestable - Told to show everything the catalogues found of one kind, beneath
 *   the library's results; with onAsk, a search also shows what can be asked for that the library
 *   does not have, and without it only the library is searched.
 * @param onHide - Told to hide something from this viewer.
 * @param onOpenShow - Told to open the programme a result stands for, since a result that is an
 *   episode is drawn as its programme and opening it should list every episode, not play that one.
 * @param onOpenPerson - Told to open somebody a search found by name, to see what of theirs is
 *   here; without it, nobody is listed.
 */
const SearchArea = ({
  search,
  onSearchChange,
  filters: chosenFilters,
  onFiltersChange,
  onPlay,
  onInspect,
  onItemsLoaded,
  watchedFractionFor,
  resumeFor,
  isKept,
  onToggleKept,
  onHide,
  onOpenShow,
  onOpenBook,
  onAsk,
  onSeeAllRequestable,
  onOpenPerson,
}: SearchAreaProps) => {
  const [kind, setKind] = useState<SearchKind>('everything');
  const [direction, setDirection] = useState(0);
  const filters = useLibraryFilters({ selected: chosenFilters, onChange: onFiltersChange });
  const [size, setSize] = useState(readGridSize);
  const [liveSearch, setLiveSearch] = useState(search);
  const prefersReducedMotion = useReducedMotionConfig();
  const results = useRef<HTMLElement>(null);

  useEffect(() => {
    setLiveSearch(search);
  }, [search]);

  const reportSearchChange = useRef(onSearchChange);

  useEffect(() => {
    reportSearchChange.current = onSearchChange;
  });

  useEffect(() => {
    if (liveSearch === search) {
      return;
    }

    const timer = setTimeout(() => {
      reportSearchChange.current(liveSearch);
    }, SETTLE_MILLISECONDS);

    return () => {
      clearTimeout(timer);
    };
  }, [liveSearch, search]);

  const reportItems = useRef(onItemsLoaded);

  useEffect(() => {
    reportItems.current = onItemsLoaded;
  });

  const libraries = useQuery(libraryQueries.all());

  const libraryIds = useMemo(
    () => (libraries.data ?? []).map((entry) => entry.id),
    [libraries.data],
  );

  const asked = useMemo(
    () => ({
      ...(liveSearch.trim() === '' ? {} : { search: liveSearch }),
      ...(kind === 'films' || kind === 'shows' ? { kind } : {}),
      ...filters.asked,
      limit: PAGE_SIZE,
    }),
    [liveSearch, kind, filters.asked],
  );

  const [settled, setSettled] = useState(asked);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(asked);
    }, SETTLE_MILLISECONDS);

    return () => {
      clearTimeout(timer);
    };
  }, [asked]);

  const found = useQuery(libraryQueries.across(libraryIds, settled));

  const originOf = useOriginOf();
  const items = useMemo(() => collapseToShows(found.data ?? []), [found.data]);
  const films = useMemo(() => items.filter((media) => !isAProgramme(media)), [items]);
  const shows = useMemo(() => items.filter(isAProgramme), [items]);
  const countOf = (some: MediaSummary[]) =>
    groupCopies(some, (media) => originOf(media.libraryId) === null).length;

  const isFilteredByLibrary =
    settled.genres !== undefined ||
    settled.decades !== undefined ||
    settled.occasions !== undefined ||
    settled.audioLanguages !== undefined ||
    settled.audioCodecs !== undefined ||
    settled.audioChannels !== undefined ||
    settled.minRating !== undefined ||
    settled.minYourStars !== undefined;

  const hasWords = settled.search !== undefined && settled.search.trim() !== '';

  const wantsMusic = hasWords && !isFilteredByLibrary;

  const foundMusic = useQuery({
    ...musicQueries.search(settled.search ?? ''),
    enabled: wantsMusic,
  });

  const music = wantsMusic
    ? (foundMusic.data ?? { tracks: [], albums: [], artists: [], playlists: [] })
    : { tracks: [], albums: [], artists: [], playlists: [] };

  const wantsBooks = onOpenBook !== undefined && hasWords && !isFilteredByLibrary;

  const foundBooks = useQuery({
    ...bookQueries.find({ search: settled.search ?? '' }),
    enabled: wantsBooks,
  });

  const everyBook = wantsBooks ? (foundBooks.data ?? []) : [];
  const books = everyBook.filter((book) => book.layout !== 'audio');
  const audiobooks = everyBook.filter((book) => book.layout === 'audio');

  const wantsPeople = onOpenPerson !== undefined && hasWords;

  const foundPeople = useQuery({
    ...libraryQueries.people(settled.search ?? ''),
    enabled: wantsPeople,
  });

  const people = wantsPeople ? (foundPeople.data ?? []) : [];

  const apart = {
    films: countOf(films),
    shows: countOf(shows),
    books: books.length,
    audiobooks: audiobooks.length,
    music: music.albums.length + music.artists.length,
    people: people.length,
  };

  const counts: Record<SearchKind, number> = {
    ...apart,
    everything:
      apart.films + apart.shows + apart.books + apart.audiobooks + apart.music + apart.people,
  };

  const howMany = counts[kind];

  const isReading =
    libraries.isPending ||
    (libraryIds.length > 0 &&
      (found.isPending ||
        (wantsBooks && foundBooks.isPending) ||
        (wantsMusic && foundMusic.isPending) ||
        (wantsPeople && foundPeople.isPending) ||
        asked !== settled));

  useEffect(() => {
    if (!isReading) {
      reportItems.current?.(items);
    }
  }, [items, isReading]);

  const choose = (next: SearchKind) => {
    setDirection(
      Math.sign(
        KINDS.findIndex((one) => one.id === next) - KINDS.findIndex((one) => one.id === kind),
      ),
    );
    setKind(next);
    results.current?.scrollIntoView({ block: 'start' });
  };

  const kinds = KINDS.filter(
    (option) =>
      (option.id !== 'people' || onOpenPerson !== undefined) &&
      ((option.id !== 'books' && option.id !== 'audiobooks') || onOpenBook !== undefined),
  );

  const isNarrowed = kind !== 'everything' || filters.selected.size > 0 || liveSearch.trim() !== '';
  const isEverything = kind === 'everything';
  const wanted = REQUESTABLE[kind];
  const isAsking = onAsk !== undefined && hasWords && wanted !== null;
  const catalogue = useDiscoverSearch(isAsking ? (settled.search ?? '') : '');
  const isShowing = (some: SearchKind) => (isEverything || kind === some) && counts[some] > 0;
  const seeAll = (some: SearchKind) =>
    isEverything
      ? {
          onSeeAll: () => {
            choose(some);
          },
        }
      : {};
  const comingKinds = EVERY_KIND.filter(
    (one) =>
      (isEverything || one === kind) &&
      ((one !== 'books' && one !== 'audiobooks') || wantsBooks) &&
      (one !== 'music' || wantsMusic),
  );
  const isWaiting = isReading && howMany === 0;

  const grid = (some: MediaSummary[]) => (
    <MediaGrid
      items={some}
      size={size}
      onPlay={onPlay}
      onInspect={onInspect}
      isSeries={isAProgramme}
      shape="poster"
      {...(onOpenShow === undefined ? {} : { onOpenShow })}
      {...(watchedFractionFor === undefined ? {} : { watchedFractionFor })}
      {...(resumeFor === undefined ? {} : { resumeFor })}
      {...(isKept === undefined ? {} : { isKept })}
      {...(onToggleKept === undefined ? {} : { onToggleKept })}
      {...(onHide === undefined ? {} : { onHide })}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--frame-back)]">
      <header
        className={cn(
          LANE,
          'relative z-10 flex shrink-0 flex-col gap-4 border-b border-[var(--card-face-line)] bg-[var(--card-face)] py-6 shadow-[var(--shadow-raised)]',
        )}
      >
        <div className="font-display">
          <TextField
            label={say('screens.searchArea.searchTheLibrary')}
            isLabelHidden
            isBare
            size="xl"
            type="search"
            hasFocusOnMount
            value={liveSearch}
            placeholder={say('screens.searchArea.everythingYouOwn')}
            onValueChange={setLiveSearch}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <FilterSplit
            label={say('screens.searchArea.filterTheLibrary')}
            scope={{
              label: say('common.whatToLookFor'),
              options: kinds,
              value: kind,
              onChange: (id) => {
                const chosen = KINDS.find((option) => option.id === id);

                if (chosen !== undefined) {
                  choose(chosen.id);
                }
              },
            }}
            groups={filters.groups}
            selected={filters.selected}
            onChange={filters.change}
          />

          {items.length === 0 ? null : (
            <GridSizeChooser
              look="joined"
              value={size}
              onValueChange={(next) => {
                setSize(next);
                saveGridSize(next);
              }}
            />
          )}

          <span className="ms-auto text-sm text-text-muted">
            {isReading || (howMany === 0 && catalogue.isPending) ? (
              <Spinner label={say('common.searching')} size="sm" />
            ) : howMany === 0 ? (
              say('screens.searchArea.nothingHere')
            ) : (
              <Sentence
                counted="common.count.results"
                count={howMany}
                fillings={{ count: <FormattedNumber value={howMany} /> }}
              />
            )}
          </span>
        </div>

        <AppliedFilters
          groups={filters.groups}
          selected={filters.selected}
          onRemove={(id) => {
            const next = new Set(filters.selected);

            next.delete(id);
            filters.change(next);
          }}
          onClear={filters.clear}
        />
      </header>

      <ScrollFade className="flex-1 rounded-none">
        <section
          ref={results}
          aria-label={say('screens.searchArea.results')}
          className={cn(LANE, 'flex flex-col gap-8 pt-5 pb-8 [--music-lane:0px] [--rail-lane:0px]')}
        >
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.div
              key={kind}
              custom={direction}
              variants={stepSlide(prefersReducedMotion, 'y')}
              initial="enter"
              animate="center"
              exit="exit"
              transition={revealTransition(prefersReducedMotion)}
              className="flex flex-col gap-8"
            >
              <div
                key={[isWaiting ? 'waiting' : 'found', ...filters.selected].join(':')}
                className="flex flex-col gap-8"
              >
                {libraries.isError || found.isError ? (
                  <CouldNotRead
                    said={say('common.theLibraryCouldNotBeRead')}
                    isTryingAgain={libraries.isFetching || found.isFetching}
                    onTryAgain={() => {
                      void libraries.refetch();
                      void found.refetch();
                    }}
                  />
                ) : isWaiting ? (
                  <SearchSkeletons
                    kinds={
                      comingKinds.length === 0
                        ? ['films', 'shows']
                        : comingKinds.flatMap((one) =>
                            one === 'music' ? (['artists', 'albums'] as const) : [one],
                          )
                    }
                  />
                ) : howMany === 0 && catalogue.isPending ? null : howMany === 0 ? (
                  <p className="max-w-prose text-text-muted">
                    {(kind === 'books' || kind === 'audiobooks') && !hasWords
                      ? say('screens.searchArea.typeTheNameOfABook')
                      : isNarrowed
                        ? hasWords && filters.selected.size === 0
                          ? say('screens.searchArea.nothingInYourLibraryMatchesQuery', {
                              query: settled.search ?? '',
                            })
                          : say('screens.searchArea.nothingMatchesAllOfThatTaking')
                        : say('screens.searchArea.thisLibraryHasNothingInIt')}
                  </p>
                ) : (
                  <>
                    {isShowing('films') ? (
                      <div className="valence-rise" style={riseDelay(0)}>
                        <ResultsSection title={say('common.films')} {...seeAll('films')}>
                          {grid(films)}
                        </ResultsSection>
                      </div>
                    ) : null}

                    {isShowing('shows') ? (
                      <div className="valence-rise" style={riseDelay(1)}>
                        <ResultsSection title={say('common.shows')} {...seeAll('shows')}>
                          {grid(shows)}
                        </ResultsSection>
                      </div>
                    ) : null}

                    {isShowing('books') && onOpenBook !== undefined ? (
                      <div className="valence-rise" style={riseDelay(2)}>
                        <BookRow title={say('common.books')} books={books} onOpen={onOpenBook} />
                      </div>
                    ) : null}

                    {isShowing('audiobooks') && onOpenBook !== undefined ? (
                      <div className="valence-rise" style={riseDelay(3)}>
                        <BookRow
                          title={say('screens.adminArea.cataloguePanel.audiobooks')}
                          books={audiobooks}
                          onOpen={onOpenBook}
                          isHeard
                        />
                      </div>
                    ) : null}

                    {isShowing('music') ? (
                      <div className="valence-rise" style={riseDelay(4)}>
                        <div className="flex flex-col gap-8 [--music-lane:0px]">
                          <ArtistShelf heading={say('common.artists')} artists={music.artists} />
                          <AlbumShelf heading={say('common.albums')} albums={music.albums} />
                        </div>
                      </div>
                    ) : null}

                    {isShowing('people') ? (
                      <div className="valence-rise" style={riseDelay(5)}>
                        <CastGrid
                          title={say('common.people')}
                          members={people.map((person) => ({
                            personId: person.personId,
                            name: person.name,
                            role: sayCount('common.count.titles', person.titleCount),
                            imageUrl: person.imageUrl,
                          }))}
                          onOpenPerson={(member) => {
                            if (member.personId !== null && member.personId !== undefined) {
                              onOpenPerson?.(member.personId);
                            }
                          }}
                        />
                      </div>
                    ) : null}
                  </>
                )}

                {onAsk === undefined || !isAsking ? null : (
                  <RequestableResults
                    query={settled.search ?? ''}
                    onAsk={onAsk}
                    className="valence-rise"
                    style={riseDelay(EVERY_KIND.length)}
                    {...(wanted === undefined ? {} : { kinds: wanted })}
                    {...(onSeeAllRequestable === undefined
                      ? {}
                      : { onSeeAll: onSeeAllRequestable })}
                  />
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>
      </ScrollFade>
    </div>
  );
};

SearchArea.displayName = 'SearchArea';

export { SearchArea };
