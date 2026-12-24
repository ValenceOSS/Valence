import { PageCard } from '@ValenceScreens/components/PageCard/PageCard';
import { Rise } from '@ValenceLabs/core/components/Rise/Rise';
import { MediaGridSkeleton } from '@ValenceScreens/components/MediaGridSkeleton/MediaGridSkeleton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LockedLibrary } from '@ValenceScreens/components/LockedLibrary/LockedLibrary';
import { arrangeForBrowsing } from '@ValenceClient/library/arrangeForBrowsing';
import { BrowseOrderSchema } from '@ValenceClient/library/BrowseOrder';
import {
  readBrowseArrangement,
  saveBrowseArrangement,
} from '@ValenceClient/library/browseArrangementPreference';
import { librariesChosen } from '@ValenceClient/library/librariesChosen';
import { isEpisodicKind } from '@ValenceContracts/functions/isEpisodicKind';
import type { Arrangement } from '@ValenceClient/library/browseArrangementPreference';
import { nameBrowseOrder } from '@ValenceClient/library/nameBrowseOrder';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ArrowDownWideNarrow as SortIcon,
  Film as FilmIcon,
  Flame as FlameIcon,
  FolderOpen as FolderOpenIcon,
  Heart as HeartIcon,
  ListFilter as ListFilterIcon,
  Tv as TvIcon,
} from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { howToFillIt } from '@ValenceClient/library/howToFillIt';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { rulesOfBrowsing } from '@ValenceClient/smart/rulesOfBrowsing';
import { CollectionEditDialog } from '@ValenceScreens/components/CollectionEditDialog/CollectionEditDialog';
import { CollectionShelf } from '@ValenceScreens/components/CollectionShelf/CollectionShelf';
import { NewCollectionButton } from '@ValenceScreens/components/NewCollectionButton/NewCollectionButton';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { unwatchedByShow } from '@ValenceClient/library/unwatchedByShow';
import { collapseToShows } from '@ValenceCore/functions/collapseToShows';
import { MediaGrid } from '@ValenceScreens/components/MediaGrid/MediaGrid';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { BrowseAreaProps, BrowseKind } from './BrowseArea.types';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { BookRow } from '@ValenceScreens/components/BookRow/BookRow';
import { AppliedFilters } from '@ValenceLabs/core/components/AppliedFilters/AppliedFilters';
import { FilterSplit } from '@ValenceLabs/core/components/FilterSplit/FilterSplit';
import { SegmentTrack } from '@ValenceLabs/core/components/SegmentTrack/SegmentTrack';
import { useLibraryFilters } from '@ValenceClient/library/useLibraryFilters';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { PageTitle } from '@ValenceScreens/components/PageTitle/PageTitle';

const PAGE_SIZE = 120;

const PAGES: Record<
  BrowseKind,
  {
    title: string;
    empty: string;
    of: Glyph;
    emptyIsAbout: 'oneLibrary' | 'everyLibrary' | 'nothingScanned';
  }
> = {
  shows: {
    title: say('common.shows'),
    empty: say('common.noShowsYet'),
    emptyIsAbout: 'oneLibrary',
    of: TvIcon,
  },
  films: {
    title: say('common.films'),
    empty: say('common.noFilmsYet'),
    emptyIsAbout: 'oneLibrary',
    of: FilmIcon,
  },
  new: {
    title: say('common.newPopular'),
    empty: say('screens.browseArea.nothingNewYet'),
    emptyIsAbout: 'everyLibrary',
    of: FlameIcon,
  },
  favourites: {
    title: say('common.favourites'),
    empty: say('screens.browseArea.nothingHasBeenFavouritedYet'),
    emptyIsAbout: 'nothingScanned',
    of: HeartIcon,
  },
};

const NOTHING_FINISHED = () => false;

const NOTHING_FOUND: readonly MediaSummary[] = [];

/**
 * A page of the library asked one question — the films, the programmes, what arrived recently, what
 * has been kept — drawn as a grid across every library rather than one at a time. Films or shows
 * filtered down to something worth keeping can be saved as a smart collection that stays up to date,
 * and the collections of films or of programmes sit above them.
 *
 * @param kind - Which question this page asks.
 * @param filters - The filters chosen, where they are kept somewhere that outlives the page, such
 *   as the address.
 * @param onFiltersChange - Told every filter chosen once one changes.
 * @param libraryId - One library to keep the page to, or null for every one of that kind.
 * @param onOpenShow - Told to open a programme, for a page whose cards stand for programmes.
 * @param onPlay - Told to start something, and where from.
 * @param onInspect - Told to open the page about something.
 * @param onItemsLoaded - Told what it drew, so an address naming an item can be resolved.
 * @param watchedFractionFor - How far through each item this viewer is.
 * @param isFinished - Whether this viewer has watched an item to the end, for how many episodes of
 *   each programme are left.
 * @param resumeFor - Where they left each item.
 * @param favourites - What they have kept, for the page that lists them.
 * @param isKept - Whether each item is kept.
 * @param onToggleKept - Told to keep something, or stop.
 * @param onHide - Told to hide something from this viewer.
 * @param keptBooks - The books this viewer has kept, for the favourites page.
 * @param onOpenBook - Told which kept book was chosen.
 */
const BrowseArea = ({
  kind,
  libraryId = null,
  filters: chosenFilters,
  onFiltersChange,
  onOpenShow,
  onPlay,
  onInspect,
  onItemsLoaded,
  watchedFractionFor,
  isFinished,
  resumeFor,
  favourites = [],
  keptBooks = [],
  onOpenBook,
  isKept,
  onToggleKept,
  onHide,
  onAddLibrary,
}: BrowseAreaProps) => {
  const [size, setSize] = useState(readGridSize);
  const [chosen, setChosen] = useState<{ kind: string; arrangement: Arrangement } | null>(null);
  const [isSavingAsSmart, setIsSavingAsSmart] = useState(false);
  const canMakeSmart = useServerHas('library.smartLists') === true;
  const { go } = usePlace();
  const page = PAGES[kind];
  const filters = useLibraryFilters(
    chosenFilters === undefined || onFiltersChange === undefined
      ? undefined
      : { selected: chosenFilters, onChange: onFiltersChange },
  );
  const arrangement = useMemo(
    () => (chosen?.kind === kind ? chosen.arrangement : readBrowseArrangement(kind)),
    [chosen, kind],
  );
  const kindBefore = useRef(kind);

  useEffect(() => {
    if (kindBefore.current !== kind) {
      kindBefore.current = kind;
      filters.clear();
    }
  });

  const reportItems = useRef(onItemsLoaded);

  useEffect(() => {
    reportItems.current = onItemsLoaded;
  });

  const libraries = useQuery(libraryQueries.all());

  const hasNoLibraries = libraries.data !== undefined && libraries.data.length === 0;

  const libraryIds = useMemo(() => {
    const every = libraries.data ?? [];
    const chosen = librariesChosen(every, libraryId);
    const holdsIt = (entry: (typeof every)[number]) =>
      (kind === 'films' && entry.kind === 'movies') ||
      (kind === 'shows' && isEpisodicKind(entry.kind));
    const asked = chosen.some(holdsIt) ? chosen : every;

    return (kind === 'films' || kind === 'shows' ? asked.filter(holdsIt) : asked).map(
      (entry) => entry.id,
    );
  }, [libraries.data, libraryId, kind]);

  const smartRules = useMemo(() => {
    if (kind !== 'films' && kind !== 'shows') {
      return undefined;
    }

    const keptTo =
      libraryId === null
        ? null
        : (libraries.data ?? []).flatMap((entry) =>
            libraryIds.includes(entry.id) &&
            (kind === 'films' ? entry.kind === 'movies' : isEpisodicKind(entry.kind))
              ? [entry.id]
              : [],
          );

    return rulesOfBrowsing({ kind, libraryIds: keptTo, asked: filters.asked, arrangement });
  }, [kind, libraryId, libraries.data, libraryIds, filters.asked, arrangement]);

  const locked = (libraries.data ?? []).filter(
    (entry) => entry.isLocked === true && libraryIds.includes(entry.id),
  );

  const kept = favourites.join(',');
  const isFilterable = kind === 'films' || kind === 'shows';

  const asked =
    kind === 'favourites'
      ? { ids: kept === '' ? [] : kept.split(','), limit: PAGE_SIZE }
      : { order: 'newest' as const, limit: PAGE_SIZE };

  const question = JSON.stringify([kind, libraryId, filters.asked]);
  const [answered, setAnswered] = useState(question);
  const isAskedAgain = answered === question;

  const found = useQuery({
    ...(isFilterable
      ? libraryQueries.everything(libraryIds, { kind, ...filters.asked })
      : libraryQueries.across(libraryIds, asked)),
    ...(isAskedAgain ? { placeholderData: keepPreviousData } : {}),
  });

  const beginning = useQuery(
    isFilterable
      ? libraryQueries.beginningOfEverything(libraryIds, { kind, ...filters.asked })
      : { ...libraryQueries.beginningOfEverything([]), enabled: false },
  );

  const arrived =
    found.data !== undefined && !found.isPlaceholderData
      ? found.data
      : isFilterable
        ? (beginning.data ?? found.data)
        : found.data;

  if (!isAskedAgain && found.data !== undefined && !found.isPlaceholderData) {
    setAnswered(question);
  }

  const answer = useMemo(() => {
    const every = arrived ?? NOTHING_FOUND;

    if (kind !== 'favourites') {
      return every;
    }

    const stillKept = new Set(kept.split(','));

    return every.filter((media) => stillKept.has(media.id));
  }, [arrived, kind, kept]);

  const items = useMemo(() => collapseToShows(answer), [answer]);
  const unwatched = useMemo(
    () =>
      kind === 'shows' && isFinished !== undefined ? unwatchedByShow(answer, isFinished) : null,
    [kind, answer, isFinished],
  );

  const shown = useMemo(
    () =>
      !isFilterable
        ? items
        : arrangeForBrowsing(answer, {
            ...arrangement,
            isFinished: isFinished ?? NOTHING_FINISHED,
          }),
    [isFilterable, items, answer, arrangement, isFinished],
  );

  const arrange = (next: Arrangement) => {
    setChosen({ kind, arrangement: next });
    saveBrowseArrangement(kind, next);
  };

  const bookIds = kind === 'favourites' ? keptBooks : [];
  const foundBooks = useQuery({
    ...bookQueries.find({ ids: bookIds }),
    ...(isAskedAgain ? { placeholderData: keepPreviousData } : {}),
  });
  const booksStillKept = new Set(bookIds);
  const books = (foundBooks.data ?? []).filter((book) => booksStillKept.has(book.id));

  const isReading =
    libraries.isPending ||
    (libraryIds.length > 0 && arrived === undefined && found.isPending) ||
    (bookIds.length > 0 && foundBooks.isPending);

  useEffect(() => {
    if (!isReading) {
      reportItems.current?.(items);
    }
  }, [items, isReading]);

  return (
    <>
      <PageCard
        header={
          <>
            <div>
              <div className="flex min-h-10 flex-wrap items-center justify-end gap-3">
                <PageTitle className="me-auto font-display text-4xl font-medium">
                  {page.title}
                </PageTitle>

                {kind === 'films' || kind === 'shows' ? (
                  <NewCollectionButton
                    holds={kind === 'films' ? 'film' : 'series'}
                    onMade={(collectionId) => {
                      go({ collection: collectionId });
                    }}
                  />
                ) : null}

                {isFilterable || isReading || items.length === 0 ? null : (
                  <GridSizeChooser
                    value={size}
                    onValueChange={(next) => {
                      setSize(next);
                      saveGridSize(next);
                    }}
                  />
                )}
              </div>
            </div>

            {isFilterable ? (
              <div className="flex items-center gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {filters.groups.length === 0 ? null : (
                    <FilterSplit
                      label={say('screens.browseArea.filterTitle', {
                        title: page.title.toLowerCase(),
                      })}
                      countLabel={(count) => sayCount('common.countFiltersOn', count)}
                      groups={filters.groups}
                      selected={filters.selected}
                      onChange={filters.change}
                    />
                  )}

                  <span className="flex-1" />

                  {isReading || items.length === 0 ? null : (
                    <SegmentTrack
                      label={say('screens.browseArea.orderTitle', {
                        title: page.title.toLowerCase(),
                      })}
                    >
                      <Button variant="ghost" size="xs" icon={SortIcon} tooltip={false}>
                        {nameBrowseOrder(arrangement.order)}
                        <ButtonMenu align="end">
                          <DropdownGroup label={say('common.order')}>
                            <DropdownRadioGroup
                              value={arrangement.order}
                              onValueChange={(id: string) => {
                                const chosen = BrowseOrderSchema.safeParse(id);

                                if (chosen.success) {
                                  arrange({ ...arrangement, order: chosen.data });
                                }
                              }}
                            >
                              {BrowseOrderSchema.options.map((order) => (
                                <DropdownRadioItem key={order} value={order} closeOnClick>
                                  {nameBrowseOrder(order)}
                                </DropdownRadioItem>
                              ))}
                            </DropdownRadioGroup>
                          </DropdownGroup>
                          <DropdownGroup label={say('common.show')}>
                            <DropdownRadioGroup
                              value={arrangement.isHidingWatched ? 'unwatched' : 'everything'}
                              onValueChange={(id: string) => {
                                arrange({ ...arrangement, isHidingWatched: id === 'unwatched' });
                              }}
                            >
                              <DropdownRadioItem value="everything" closeOnClick>
                                {say('common.everything')}
                              </DropdownRadioItem>
                              <DropdownRadioItem value="unwatched" closeOnClick>
                                {say('common.onlyWhatYouHaveNotWatched')}
                              </DropdownRadioItem>
                            </DropdownRadioGroup>
                          </DropdownGroup>
                        </ButtonMenu>
                      </Button>
                    </SegmentTrack>
                  )}
                </div>

                {isReading || items.length === 0 ? null : (
                  <GridSizeChooser
                    className="shrink-0"
                    value={size}
                    onValueChange={(next) => {
                      setSize(next);
                      saveGridSize(next);
                    }}
                  />
                )}
              </div>
            ) : null}

            {!isFilterable ? null : (
              <div className="flex flex-wrap items-center gap-3">
                <AppliedFilters
                  groups={filters.groups}
                  selected={filters.selected}
                  onRemove={(id) => {
                    const next = new Set(filters.selected);

                    next.delete(id);
                    filters.change(next);
                  }}
                  onClear={filters.clear}
                  label={say('ui.appliedFilters.appliedFilters')}
                  removeLabel={(said) => say('ui.appliedFilters.removeSaid', { said })}
                  clearLabel={say('common.clearAll')}
                />

                {!canMakeSmart ||
                smartRules?.rules.some((rule) => rule.kind !== 'library') !== true ? null : (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={ListFilterIcon}
                    tooltip={false}
                    onClick={() => {
                      setIsSavingAsSmart(true);
                    }}
                  >
                    {say('common.saveAsSmartCollection')}
                  </Button>
                )}
              </div>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-6 px-(--rail-lane)">
          {locked.map((entry) => (
            <LockedLibrary key={entry.id} library={entry} />
          ))}

          {kind === 'films' || kind === 'shows' ? (
            <CollectionShelf
              holds={kind === 'films' ? 'film' : 'series'}
              className="-mx-[var(--rail-lane)]"
              onOpen={(collectionId) => {
                go({ collection: collectionId });
              }}
            />
          ) : null}

          <Rise step={1}>
            <section aria-label={page.title} className="flex flex-col gap-5">
              {libraries.isError || found.isError ? (
                <ErrorState
                  title={say('screens.browseArea.titleCouldNotBeRead', { title: page.title })}
                  tryingAgain={libraries.isFetching || found.isFetching}
                  onTryAgain={() => {
                    void libraries.refetch();
                    void found.refetch();
                  }}
                />
              ) : isReading ? (
                <MediaGridSkeleton
                  size={size}
                  shape={kind === 'films' || kind === 'shows' ? 'poster' : 'wide'}
                  label={say('common.loadingTitle', { title: page.title.toLowerCase() })}
                />
              ) : items.length === 0 && books.length === 0 ? (
                hasNoLibraries ? (
                  <EmptyState
                    icon={FolderOpenIcon}
                    title={say('common.noLibrariesYet')}
                    detail={howToFillIt('noLibraries', onAddLibrary !== undefined)}
                    {...(onAddLibrary === undefined
                      ? {}
                      : { action: { label: say('common.addALibrary'), onPress: onAddLibrary } })}
                  />
                ) : page.emptyIsAbout === 'nothingScanned' ? (
                  <EmptyState icon={page.of} title={page.empty} />
                ) : (
                  <EmptyState
                    icon={page.of}
                    title={page.empty}
                    detail={howToFillIt(page.emptyIsAbout, onAddLibrary !== undefined)}
                    {...(onAddLibrary === undefined
                      ? {}
                      : { action: { label: say('common.scanIt'), onPress: onAddLibrary } })}
                  />
                )
              ) : (
                <>
                  {items.length === 0 ? null : (
                    <MediaGrid
                      items={shown}
                      size={size}
                      isSeries={kind === 'shows'}
                      shape={kind === 'films' || kind === 'shows' ? 'poster' : 'wide'}
                      {...(onOpenShow === undefined ? {} : { onOpenShow })}
                      onPlay={onPlay}
                      onInspect={onInspect}
                      {...(watchedFractionFor === undefined ? {} : { watchedFractionFor })}
                      {...(unwatched === null
                        ? {}
                        : {
                            unwatchedFor: (media: MediaSummary) =>
                              unwatched.get(media.seriesId ?? media.seriesTitle ?? ''),
                          })}
                      {...(resumeFor === undefined ? {} : { resumeFor })}
                      {...(isKept === undefined ? {} : { isKept })}
                      {...(onToggleKept === undefined ? {} : { onToggleKept })}
                      {...(onHide === undefined ? {} : { onHide })}
                    />
                  )}

                  {books.length === 0 || onOpenBook === undefined ? null : (
                    <BookRow title={say('common.books')} books={books} onOpen={onOpenBook} />
                  )}
                </>
              )}
            </section>
          </Rise>
        </div>
      </PageCard>

      {smartRules !== undefined && canMakeSmart ? (
        <CollectionEditDialog
          isOpen={isSavingAsSmart}
          isSmart
          startsWithRules={smartRules}
          onClose={() => {
            setIsSavingAsSmart(false);
          }}
          onSaved={(collectionId) => {
            go({ collection: collectionId });
          }}
        />
      ) : null}
    </>
  );
};

BrowseArea.displayName = 'BrowseArea';

export { BrowseArea };
