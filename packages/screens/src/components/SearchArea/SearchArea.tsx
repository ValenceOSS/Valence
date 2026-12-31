import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { stepSlide } from "@ValenceScreens/motion/stepSlide";
import { Rise } from "@ValenceLabs/core/components/Rise/Rise";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { ScrollArea } from "@ValenceLabs/core/components/ScrollArea/ScrollArea";
import { cn } from "@ValenceLabs/core/functions/cn";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { CastGrid } from "@ValenceScreens/components/CastGrid/CastGrid";
import { collapseToShows } from "@ValenceCore/functions/collapseToShows";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { groupCopies } from "@ValenceScreens/library/groupCopies";
import { MediaGrid } from "@ValenceScreens/components/MediaGrid/MediaGrid";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";
import { readGridSize, saveGridSize } from "@ValenceScreens/library/gridSizePreference";
import { useLibraryFilters } from "@ValenceClient/library/useLibraryFilters";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type {
  SearchAreaProps,
  SearchKind,
} from "@ValenceScreens/components/SearchArea/SearchArea.types";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { AlbumShelf } from "@ValenceScreens/components/AlbumShelf/AlbumShelf";
import { ArtistShelf } from "@ValenceScreens/components/ArtistShelf/ArtistShelf";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import { RequestableResults } from "@ValenceScreens/components/SearchArea/components/RequestableResults/RequestableResults";
import { RecentSearches } from "@ValenceScreens/components/SearchArea/components/RecentSearches/RecentSearches";
import { useRecentSearches } from "@ValenceClient/recentSearches/useRecentSearches";
import { useDiscoverSearch } from "@ValenceClient/requests/useDiscoverSearch";
import type { DiscoverKind } from "@ValenceScreens/components/RequestsPage/components/DiscoverResults/DiscoverResults.types";
import { ResultsSection } from "@ValenceScreens/components/SearchArea/components/ResultsSection/ResultsSection";
import { SearchSkeletons } from "@ValenceScreens/components/SearchArea/components/SearchSkeletons/SearchSkeletons";
import { AppliedFilters } from "@ValenceLabs/core/components/AppliedFilters/AppliedFilters";
import { FilterSplit } from "@ValenceLabs/core/components/FilterSplit/FilterSplit";
import { t } from "@ValenceI18n/t";
import { Sentence } from "@ValenceScreens/components/Sentence/Sentence";

const LIBRARY_SETTLES_AFTER_MS = 120;

const SETTLE_MILLISECONDS = 250;

const isAProgramme = (media: MediaSummary): boolean =>
  media.seriesTitle !== null && media.seriesTitle !== undefined;

const PAGE_SIZE = 60;

const KINDS: { id: SearchKind; label: string }[] = [
  { id: "everything", label: t("common.everything") },
  { id: "films", label: t("common.films") },
  { id: "shows", label: t("common.shows") },
  { id: "books", label: t("common.books") },
  { id: "audiobooks", label: t("screens.adminArea.cataloguePanel.audiobooks") },
  { id: "music", label: t("common.music") },
  { id: "people", label: t("common.people") },
];

const EVERY_KIND = ["films", "shows", "books", "audiobooks", "music"] as const;

const LANE = "px-4 sm:px-6";

const REQUESTABLE: Record<SearchKind, ReadonlySet<DiscoverKind> | null | undefined> = {
  everything: undefined,
  films: new Set(["films"]),
  shows: new Set(["shows"]),
  books: new Set(["books"]),
  audiobooks: new Set(["books"]),
  music: new Set(["artists"]),
  people: null,
};

/**
 * Searching the libraries, and narrowing them, across the full width of the sheet it stands in: the
 * field and the kinds of thing to look for at the top, and what was found beneath, held in the shape
 * of each kind while it is still on its way. A field on its own answers "what is this called", and
 * most of the time somebody is asking something looser — a kind of thing, a decade, an evening's
 * worth of something. Both are asked of the server rather than of the page, since a library is
 * longer than one page of it. What was found stays while the next answer is on its way and is changed
 * in place, so the results follow the typing rather than going and coming back with every letter.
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
  const [kind, setKind] = useState<SearchKind>("everything");
  const [direction, setDirection] = useState(0);
  const filters = useLibraryFilters({ selected: chosenFilters, onChange: onFiltersChange });
  const [size, setSize] = useState(readGridSize);
  const [liveSearch, setLiveSearch] = useState(search);
  const prefersReducedMotion = useReducedMotionConfig();
  const results = useRef<HTMLElement>(null);
  const recent = useRecentSearches();

  const opened = () => {
    recent.remember(liveSearch);
  };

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
      ...(liveSearch.trim() === "" ? {} : { search: liveSearch }),
      ...(kind === "films" || kind === "shows" ? { kind } : {}),
      ...filters.asked,
      limit: PAGE_SIZE,
    }),
    [liveSearch, kind, filters.asked],
  );

  const settled = useSettled(asked, LIBRARY_SETTLES_AFTER_MS);
  const catalogueSearch = useSettled(liveSearch, SETTLE_MILLISECONDS);

  const found = useQuery({
    ...libraryQueries.across(libraryIds, settled),
    ...(libraryIds.length === 0 ? {} : { placeholderData: keepPreviousData }),
  });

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

  const hasWords = settled.search !== undefined && settled.search.trim() !== "";

  const wantsMusic = hasWords && !isFilteredByLibrary;

  const foundMusic = useQuery({
    ...musicQueries.search(settled.search ?? ""),
    enabled: wantsMusic,
    placeholderData: keepPreviousData,
  });

  const music = wantsMusic
    ? (foundMusic.data ?? { tracks: [], albums: [], artists: [], playlists: [] })
    : { tracks: [], albums: [], artists: [], playlists: [] };

  const wantsBooks = onOpenBook !== undefined && hasWords && !isFilteredByLibrary;

  const foundBooks = useQuery({
    ...bookQueries.find({ search: settled.search ?? "" }),
    enabled: wantsBooks,
    placeholderData: keepPreviousData,
  });

  const everyBook = wantsBooks ? (foundBooks.data ?? []) : [];
  const books = everyBook.filter((book) => book.layout !== "audio");
  const audiobooks = everyBook.filter((book) => book.layout === "audio");

  const wantsPeople = onOpenPerson !== undefined && hasWords;

  const foundPeople = useQuery({
    ...libraryQueries.people(settled.search ?? ""),
    enabled: wantsPeople,
    placeholderData: keepPreviousData,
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

  const isAnswered = (query: { isPending: boolean; isPlaceholderData: boolean }) =>
    !query.isPending && !query.isPlaceholderData;

  const isReading =
    libraries.isPending ||
    (libraryIds.length > 0 &&
      (!isAnswered(found) ||
        (wantsBooks && !isAnswered(foundBooks)) ||
        (wantsMusic && !isAnswered(foundMusic)) ||
        (wantsPeople && !isAnswered(foundPeople)) ||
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
    results.current?.scrollIntoView({ block: "start" });
  };

  const kinds = KINDS.filter(
    (option) =>
      (option.id !== "people" || onOpenPerson !== undefined) &&
      ((option.id !== "books" && option.id !== "audiobooks") || onOpenBook !== undefined),
  );

  const isNarrowed = kind !== "everything" || filters.selected.size > 0 || liveSearch.trim() !== "";
  const isEverything = kind === "everything";
  const wanted = REQUESTABLE[kind];
  const isAsking = onAsk !== undefined && hasWords && wanted !== null;
  const catalogue = useDiscoverSearch(isAsking ? catalogueSearch : "");
  const isCatalogueComing = catalogue.isPending || (isAsking && catalogueSearch !== liveSearch);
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
      ((one !== "books" && one !== "audiobooks") || wantsBooks) &&
      (one !== "music" || wantsMusic),
  );
  const isWaiting = isReading && howMany === 0;

  const grid = (some: MediaSummary[]) => (
    <MediaGrid
      items={some}
      size={size}
      onPlay={(media, startSeconds) => {
        opened();
        onPlay(media, startSeconds);
      }}
      onInspect={(media) => {
        opened();
        onInspect(media);
      }}
      isSeries={isAProgramme}
      shape="poster"
      {...(onOpenShow === undefined
        ? {}
        : {
            onOpenShow: (media: MediaSummary) => {
              opened();
              onOpenShow(media);
            },
          })}
      {...(watchedFractionFor === undefined ? {} : { watchedFractionFor })}
      {...(resumeFor === undefined ? {} : { resumeFor })}
      {...(isKept === undefined ? {} : { isKept })}
      {...(onToggleKept === undefined ? {} : { onToggleKept })}
      {...(onHide === undefined ? {} : { onHide })}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header
        className={cn(
          LANE,
          "relative z-10 flex shrink-0 flex-col gap-4 border-b border-line bg-raised py-6 shadow-(--shadow-raise)",
        )}
      >
        <RecentSearches
          searches={recent.searches}
          isFieldEmpty={liveSearch.trim() === ""}
          onChoose={(words) => {
            setLiveSearch(words);
            onSearchChange(words);
            recent.remember(words);
          }}
          onForget={recent.forget}
          onClear={recent.clear}
        >
          <div className="font-display">
            <Input
              aria-label={t("screens.searchArea.searchTheLibrary")}
              look="bare"
              size="xl"
              type="search"
              autoFocus
              value={liveSearch}
              placeholder={t("screens.searchArea.everythingYouOwn")}
              onValueChange={(next: string) => {
                setLiveSearch(next);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  opened();
                }
              }}
            />
          </div>
        </RecentSearches>

        <div className="flex flex-wrap items-center gap-3">
          <FilterSplit
            label={t("screens.searchArea.filterTheLibrary")}
            scope={{
              label: t("common.whatToLookFor"),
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
            countLabel={(count) => t("common.countFiltersOn", { count })}
          />

          {items.length === 0 ? null : (
            <GridSizeChooser
              value={size}
              onValueChange={(next) => {
                setSize(next);
                saveGridSize(next);
              }}
            />
          )}

          <span className="ms-auto text-sm text-muted">
            {isReading || (howMany === 0 && isCatalogueComing) ? (
              <Spinner label={t("common.searching")} size="sm" />
            ) : howMany === 0 ? (
              t("screens.searchArea.nothingHere")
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
          label={t("ui.appliedFilters.appliedFilters")}
          removeLabel={(said) => t("ui.appliedFilters.removeSaid", { said })}
          clearLabel={t("common.clearAll")}
        />
      </header>

      <ScrollArea className="flex-1">
        <section
          ref={results}
          aria-label={t("screens.searchArea.results")}
          className={cn(LANE, "flex flex-col gap-8 pt-5 pb-8 [--music-lane:0px] [--rail-lane:0px]")}
        >
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.div
              key={kind}
              custom={direction}
              variants={stepSlide(prefersReducedMotion, "y")}
              initial="enter"
              animate="center"
              exit="exit"
              transition={revealTransition(prefersReducedMotion)}
              className="flex flex-col gap-8"
            >
              <div
                key={[isWaiting ? "waiting" : "found", ...filters.selected].join(":")}
                className="flex flex-col gap-8"
              >
                {libraries.isError || found.isError ? (
                  <ErrorState
                    title={t("common.theLibraryCouldNotBeRead")}
                    tryingAgain={libraries.isFetching || found.isFetching}
                    onTryAgain={() => {
                      void libraries.refetch();
                      void found.refetch();
                    }}
                  />
                ) : isWaiting ? (
                  <SearchSkeletons
                    kinds={
                      comingKinds.length === 0
                        ? ["films", "shows"]
                        : comingKinds.flatMap((one) =>
                            one === "music" ? (["artists", "albums"] as const) : [one],
                          )
                    }
                  />
                ) : howMany === 0 && isCatalogueComing ? null : howMany === 0 ? (
                  <p className="max-w-prose text-muted">
                    {(kind === "books" || kind === "audiobooks") && !hasWords
                      ? t("screens.searchArea.typeTheNameOfABook")
                      : isNarrowed
                        ? hasWords && filters.selected.size === 0
                          ? t("screens.searchArea.nothingInYourLibraryMatchesQuery", {
                              query: settled.search ?? "",
                            })
                          : t("screens.searchArea.nothingMatchesAllOfThatTaking")
                        : t("screens.searchArea.thisLibraryHasNothingInIt")}
                  </p>
                ) : (
                  <>
                    {isShowing("films") ? (
                      <Rise step={0}>
                        <ResultsSection title={t("common.films")} {...seeAll("films")}>
                          {grid(films)}
                        </ResultsSection>
                      </Rise>
                    ) : null}

                    {isShowing("shows") ? (
                      <Rise step={1}>
                        <ResultsSection title={t("common.shows")} {...seeAll("shows")}>
                          {grid(shows)}
                        </ResultsSection>
                      </Rise>
                    ) : null}

                    {isShowing("books") && onOpenBook !== undefined ? (
                      <Rise step={2}>
                        <BookRow
                          title={t("common.books")}
                          books={books}
                          onOpen={(book) => {
                            opened();
                            onOpenBook(book);
                          }}
                        />
                      </Rise>
                    ) : null}

                    {isShowing("audiobooks") && onOpenBook !== undefined ? (
                      <Rise step={3}>
                        <BookRow
                          title={t("screens.adminArea.cataloguePanel.audiobooks")}
                          books={audiobooks}
                          onOpen={(book) => {
                            opened();
                            onOpenBook(book);
                          }}
                          isHeard
                        />
                      </Rise>
                    ) : null}

                    {isShowing("music") ? (
                      <Rise step={4}>
                        <div
                          className="flex flex-col gap-8 [--music-lane:0px]"
                          onClickCapture={opened}
                        >
                          <ArtistShelf heading={t("common.artists")} artists={music.artists} />
                          <AlbumShelf heading={t("common.albums")} albums={music.albums} />
                        </div>
                      </Rise>
                    ) : null}

                    {isShowing("people") ? (
                      <Rise step={5}>
                        <CastGrid
                          title={t("common.people")}
                          members={people.map((person) => ({
                            personId: person.personId,
                            name: person.name,
                            role: t("common.count.titles", { count: person.titleCount }),
                            imageUrl: person.imageUrl,
                          }))}
                          onOpenPerson={(member) => {
                            if (member.personId !== null && member.personId !== undefined) {
                              opened();
                              onOpenPerson?.(member.personId);
                            }
                          }}
                        />
                      </Rise>
                    ) : null}
                  </>
                )}

                {onAsk === undefined || !isAsking ? null : (
                  <Rise step={EVERY_KIND.length}>
                    <RequestableResults
                      query={catalogueSearch}
                      onAsk={(asking) => {
                        opened();
                        onAsk(asking);
                      }}
                      {...(wanted === undefined ? {} : { kinds: wanted })}
                      {...(onSeeAllRequestable === undefined
                        ? {}
                        : { onSeeAll: onSeeAllRequestable })}
                    />
                  </Rise>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>
      </ScrollArea>
    </div>
  );
};

SearchArea.displayName = "SearchArea";

export { SearchArea };
