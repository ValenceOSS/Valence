import { cardArtworkOf } from '@ValenceClient/library/cardArtworkOf';
import { useArtworkWarming } from '@ValenceScreens/library/useArtworkWarming';
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FolderOpen as FolderOpenIcon } from '@keyline-icons/react';
import { VirtualStack } from '@ValenceLabs/core/components/VirtualStack/VirtualStack';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { freshFlags } from '@ValenceClient/library/freshFlags';
import { BackToTop } from '@ValenceScreens/components/BackToTop/BackToTop';
import { ComingUp } from '@ValenceScreens/components/ComingUp/ComingUp';
import { SplashScreenWithBrand } from '@ValenceScreens/components/SplashScreenWithBrand/SplashScreenWithBrand';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Hero } from '@ValenceScreens/components/Hero/Hero';
import { groupIntoRails, RESUMING } from '@ValenceClient/library/groupIntoRails';
import type { Rail, RailOpens } from '@ValenceClient/library/groupIntoRails';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { showIdOf } from '@ValenceClient/library/showIdOf';
import { pickUpFrom } from '@ValenceClient/library/pickUpFrom';
import { watchedAtFor } from '@ValenceClient/playback/watchedAtFor';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { pickFeatured } from '@ValenceClient/library/pickFeatured';
import { cn } from '@ValenceLabs/core/functions/cn';
import { ScreenTimeLeft } from '@ValenceScreens/components/ScreenTimeLeft/ScreenTimeLeft';
import { ListeningRow } from './components/ListeningRow/ListeningRow';
import { LISTENING_ROWS } from '@ValenceScreens/library/LISTENING_ROWS';
import { useListeningRows } from '@ValenceScreens/library/useListeningRows';
import { LibraryRail } from '@ValenceScreens/components/LibraryBrowser/components/LibraryRail/LibraryRail';
import { EmptyLibrary } from '@ValenceScreens/components/LibraryBrowser/components/EmptyLibrary/EmptyLibrary';
import { byMediaId } from '@ValenceClient/playback/watchProgress';
import { hasWatchedAnything } from '@ValenceClient/playback/hasWatchedAnything';
import { resumeFor } from '@ValenceClient/playback/resumeFor';
import { useHomeRows } from '@ValenceClient/library/useHomeRows';
import { useKidsHomeRows } from '@ValenceClient/library/useKidsHomeRows';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { useDismissWithUndo } from '@ValenceScreens/library/useDismissWithUndo';
import { useShell } from '@ValenceClient/shell/useShell';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { isOnItsFirstTry } from '@ValenceClient/query/isOnItsFirstTry';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import type { LibraryKind, MediaSummary } from '@ValenceContracts/schemas/Library';
import type { LibraryBrowserProps } from './LibraryBrowser.types';
import { say } from '@ValenceI18n/say';
import { useKeepGenreOffHome } from '@ValenceScreens/home/useKeepGenreOffHome';
import { thePageScroller } from '@ValenceLabs/core/functions/thePageScroller';

const HERO_COUNT = 5;

const WARMED_PER_RAIL = 10;

const WARMED_RAILS = 10;

const NEAR_THE_END_PX = 3000;

const RAIL_HEIGHT = 360;

const RAIL_GAP = 40;

const PAGE_SIZE = 60;

const SEARCH_DEBOUNCE_MS = 250;

const HERO_SAMPLE = 200;

const WATCHABLE: ReadonlySet<LibraryKind> = new Set(['movies', 'shows', 'anime']);

const LISTENING = 'listening:';

const LISTENING_COMES_AFTER = 2;

/**
 * The front of the server: a hero drawn from everything on it, and the rows beneath it.
 *
 * Every library holding something to watch, together — films and programmes on one page rather than
 * one library at a time behind a switch. Choosing between them is what the bar along the top is for,
 * and a second way of choosing on the page itself was the same question asked twice. Books to
 * read are left to their own section.
 *
 * Things to hear stand among the rows on the front page, after the first two: the audiobooks
 * somebody is partway through, the mixes made for them, the records they played lately and the
 * newest records, each only where the server has something for it.
 *
 * Beneath the hero it is a handful of rows rather than the library laid end to end: carrying on,
 * what somebody is likely to want, what is new, what is well thought of, and a few genres. A server
 * with six thousand films is still a page of a dozen rows; the rest is what the sections along the
 * top and search are for. Genres keep arriving as somebody scrolls, a few at a time, so the page
 * goes on for as long as there is something new to show. Searching trades the rows for the answer.
 *
 * It reads until the first of the rows, Coming up, and what the hero says of its first title are
 * all in, so the page arrives whole rather than with a row or a paragraph dropping in after it.
 * Once it has arrived, what it waited for is read again behind the page, a new first title for the
 * hero or Coming up asked again after failing, rather than taking the page away while it is; and
 * it waits only for each one's first try, so one that fails shows the page rather than holding it
 * through every retry.
 *
 * Once everything is in, the page is made a slice at a time in the gaps between frames, and only
 * said to be read once it is drawn, so whatever moves on the screen held over it keeps moving.
 *
 * @param search - What is in the search box.
 * @param onPlay - Told to open the page about something.
 * @param onWatch - Told to start something, and where from.
 * @param onShow - Told to open a programme rather than an episode.
 * @param onOpenShow - Told to open the programme an episode belongs to.
 * @param onItemsLoaded - Told what it drew, so an address naming an item can be resolved.
 * @param onFeatureChange - Told which item the hero is showing.
 * @param onPalette - Told the colours on screen, so the page can be lit by them.
 * @param onAddLibrary - Told to add a library, where the viewer may.
 * @param hasHero - Whether to open with a hero at all; a child's home opens with one only until it
 *   has watched a minute of something, and has rows of its own to open with.
 * @param isKept - Whether each item is kept.
 * @param onToggleKept - Told to keep something, or stop.
 * @param onHide - Told to hide something from this viewer.
 * @param onReading - Told whether it is still reading, so that whoever is holding a screen over it
 *   can keep holding it until there is something behind it worth showing.
 */
const LibraryBrowser = ({
  search = '',
  hasHero = false,
  onFeatureChange,
  onPalette,
  onItemsLoaded,
  onOpenShow,
  isKept,
  onToggleKept,
  onHide,
  onAddLibrary,
  onPlay,
  onShow,
  onWatch,
  onReading,
}: LibraryBrowserProps) => {
  const { go } = usePlace();
  const { user } = useShell();
  const [appliedSearch, setAppliedSearch] = useState('');

  const askedFor = useQuery(libraryQueries.all());
  const libraries = useMemo(() => askedFor.data ?? [], [askedFor.data]);

  const watchable = useMemo(
    () => libraries.filter((entry) => WATCHABLE.has(entry.kind)).map((entry) => entry.id),
    [libraries],
  );

  const isHome = appliedSearch === '';

  const page = useQuery({
    ...libraryQueries.across(watchable, { search: appliedSearch, limit: PAGE_SIZE }),
    enabled: watchable.length > 0 && !isHome,
  });

  const items = page.data ?? [];

  const sample = useQuery({
    ...libraryQueries.across(watchable, { search: '', limit: HERO_SAMPLE, forHome: true }),
    placeholderData: keepPreviousData,
  });

  const heroItems = useMemo(() => sample.data ?? [], [sample.data]);

  const sampleIds = heroItems.map((item) => item.id).join(' ');
  const [picked, setPicked] = useState(() => ({
    of: sampleIds,
    items: pickFeatured(heroItems, HERO_COUNT),
  }));

  if (picked.of !== sampleIds) {
    setPicked({ of: sampleIds, items: pickFeatured(heroItems, HERO_COUNT) });
  }

  const heroPicks = useMemo(
    () => picked.items.map((one) => heroItems.find((item) => item.id === one.id) ?? one),
    [picked.items, heroItems],
  );

  const watched = useQuery(viewingQueries.progress());
  const progress = useMemo(() => byMediaId(watched.data ?? []), [watched.data]);
  const queryClient = useQueryClient();

  const [hasArrived, setHasArrived] = useState(false);
  const whoIsWatching = useQuery(profileQueries.watching());
  const isProfileAwaited = !hasArrived && isOnItsFirstTry(whoIsWatching);
  const isKids = useIsWatchingKids();
  const viewerId = isProfileAwaited ? null : (whoIsWatching.data?.id ?? user.id);
  const everyonesHome = useHomeRows(
    isKids ? null : viewerId,
    watchable,
    progress,
    isHome && !isProfileAwaited && !isKids,
    !watched.isLoading,
  );
  const kidsHome = useKidsHomeRows(
    isKids ? viewerId : null,
    watchable,
    progress,
    isHome && !isProfileAwaited && isKids,
    !watched.isLoading,
  );
  const home = isKids ? kidsHome : everyonesHome;
  const showsHero =
    hasHero &&
    (!isKids || ((watched.isFetched || !watched.isLoading) && !hasWatchedAnything(progress)));
  const dismiss = useDismissWithUndo();
  const { hasMore, isReadingMore, showMore } = home;

  const [end, setEnd] = useState<HTMLDivElement | null>(null);
  const [nearEndAt, setNearEndAt] = useState<number | null>(null);
  const askedAt = useRef<number | null>(null);
  const [isAtEnd, setIsAtEnd] = useState(false);

  useEffect(() => {
    if (end === null || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const watching = new IntersectionObserver(([entry]) => {
      setIsAtEnd(entry?.isIntersecting === true);
    });

    watching.observe(end);

    return () => {
      watching.disconnect();
    };
  }, [end]);
  const [openedAt] = useState(() => Date.now());

  const homeRails = home.rails;
  const everyListening = useListeningRows();
  const listening = isKids ? [] : everyListening;
  const listeningAt = Math.min(LISTENING_COMES_AFTER, homeRails.length);
  const rails = isHome ? homeRails : groupIntoRails(items, openedAt, progress);
  const drawnRails = isHome
    ? [
        ...homeRails.slice(0, listeningAt),
        ...listening.map((row): Rail => ({ id: `${LISTENING}${row}`, title: '', items: [] })),
        ...homeRails.slice(listeningAt),
      ]
    : rails;

  useEffect(() => {
    if (end === null) {
      return;
    }

    let frame = 0;

    const measure = () => {
      const { top } = end.getBoundingClientRect();
      const at = Math.round(top + (thePageScroller()?.scrollTop ?? window.scrollY));
      const newest = at - (askedAt.current ?? 0);

      frame = 0;
      setNearEndAt(top - window.innerHeight < Math.max(NEAR_THE_END_PX, newest / 2) ? at : null);
    };

    const measureSoon = () => {
      if (frame === 0) {
        frame = requestAnimationFrame(measure);
      }
    };

    measure();
    const page = thePageScroller() ?? window;
    page.addEventListener('scroll', measureSoon, { passive: true });
    window.addEventListener('resize', measureSoon);

    return () => {
      cancelAnimationFrame(frame);
      page.removeEventListener('scroll', measureSoon);
      window.removeEventListener('resize', measureSoon);
    };
  }, [end, rails.length]);

  useEffect(() => {
    if (
      isHome &&
      nearEndAt !== null &&
      hasMore &&
      !isReadingMore &&
      nearEndAt !== askedAt.current
    ) {
      askedAt.current = nearEndAt;
      showMore();
    }
  }, [isHome, nearEndAt, hasMore, isReadingMore, showMore]);
  const shown = rails.flatMap((rail) => rail.items);

  useArtworkWarming(
    [
      ...rails.slice(0, WARMED_RAILS),
      ...rails.slice(Math.max(WARMED_RAILS, rails.length - WARMED_RAILS)),
    ].flatMap(({ standsForShows = false, showOf, isRound = false, items: railItems }) =>
      railItems.slice(0, WARMED_PER_RAIL).map((media) => {
        const isShow = isHome && standsForShows && showIdOf(media) !== null;
        const isPoster = isHome && isKids && showOf === undefined && !isRound;
        const picture = cardArtworkOf(media, {
          shape: isShow || isPoster ? 'poster' : 'wide',
          isSeries: isShow,
          drawsLarge: false,
        });

        return isHome && !isPoster ? picture.wide : picture.resting;
      }),
    ),
  );
  const shownKey = shown.map((media) => media.id).join(',');

  const flagOf = useMemo(
    () => freshFlags([...heroItems, ...rails.flatMap((rail) => rail.items)], openedAt),
    [heroItems, rails, openedAt],
  );

  const reportItems = useRef(onItemsLoaded);
  const shownRef = useRef(shown);

  useEffect(() => {
    reportItems.current = onItemsLoaded;
    shownRef.current = shown;
  });

  useEffect(() => {
    if (shownRef.current.length > 0) {
      reportItems.current?.(shownRef.current);
    }
  }, [shownKey]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedSearch(search);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [search]);

  const firstPick = showsHero ? heroPicks[0] : undefined;
  const firstSeries = firstPick === undefined ? null : showIdOf(firstPick);
  const firstFilm = useQuery({
    ...libraryQueries.detail(firstPick?.id ?? null),
    enabled: firstPick !== undefined && firstSeries === null,
  });
  const firstShow = useQuery(
    libraryQueries.show(firstSeries === null ? null : (firstPick?.libraryId ?? null), firstSeries),
  );
  const comingUp = useQuery({
    ...libraryQueries.comingUp(),
    enabled: isHome && !isKids && onShow !== undefined,
  });

  const isWaitingToArrive =
    !hasArrived &&
    (isOnItsFirstTry(firstFilm) || isOnItsFirstTry(firstShow) || isOnItsFirstTry(comingUp));
  const isReading =
    askedFor.isPending ||
    page.isLoading ||
    (isHome && isProfileAwaited) ||
    home.isReading ||
    (showsHero && watchable.length > 0 && sample.isPending) ||
    isWaitingToArrive;

  if (!hasArrived && !isReading) {
    setHasArrived(true);
  }

  const isStillToDraw = useDeferredValue(isReading) || isReading;

  const tellTheScreen = useRef(onReading);

  useLayoutEffect(() => {
    tellTheScreen.current = onReading;
  });

  useLayoutEffect(() => {
    tellTheScreen.current?.(isStillToDraw);

    return () => {
      tellTheScreen.current?.(false);
    };
  }, [isStillToDraw]);

  const told = useRef({ onPlay, onShow, onWatch, onOpenShow, onToggleKept, onHide });

  useEffect(() => {
    told.current = { onPlay, onShow, onWatch, onOpenShow, onToggleKept, onHide };
  });

  const inspect = useCallback((media: MediaSummary) => {
    told.current.onPlay(media);
  }, []);

  const openShow = useCallback((media: MediaSummary) => {
    told.current.onOpenShow?.(media);
  }, []);

  const openRail = useCallback(
    (opens: RailOpens) => {
      go({ section: opens.section, filters: opens.filters });
    },
    [go],
  );

  const keepGenreOffHome = useKeepGenreOffHome();

  const toggleKept = useCallback((media: MediaSummary) => {
    told.current.onToggleKept?.(media);
  }, []);

  const hide = useCallback((media: MediaSummary) => {
    told.current.onHide?.(media);
  }, []);

  const start = useCallback((media: MediaSummary, startSeconds: number) => {
    const { onWatch: watch, onPlay: open } = told.current;

    if (watch === undefined) {
      open(media);

      return;
    }

    watch(media, startSeconds);
  }, []);

  const playShow = useCallback(
    async (media: MediaSummary) => {
      const series = showIdOf(media);
      const detail =
        series === null
          ? null
          : await queryClient
              .fetchQuery(libraryQueries.show(media.libraryId, series))
              .catch(() => null);
      const pickedUp =
        detail === null
          ? null
          : pickUpFrom(detail, {
              resumeFor: (mediaId) => resumeFor(progress, mediaId),
              isFinished: (mediaId) => progress.get(mediaId)?.isFinished === true,
              watchedAt: (mediaId) => watchedAtFor(progress, mediaId),
            });

      if (pickedUp !== null) {
        start(pickedUp.episode, pickedUp.startSeconds);

        return;
      }

      const { onShow: show, onPlay: open } = told.current;

      if (series !== null && show !== undefined) {
        show(series);

        return;
      }

      open(media);
    },
    [queryClient, progress, start],
  );

  const playShowCard = useCallback(
    (media: MediaSummary) => {
      void playShow(media);
    },
    [playShow],
  );

  if (askedFor.isError || page.isError) {
    return (
      <ErrorState
        title={say('common.yourLibraryCouldNotBeRead')}
        size="page"
        tryingAgain={askedFor.isFetching || page.isFetching}
        onTryAgain={() => {
          void askedFor.refetch();
          void page.refetch();
        }}
      />
    );
  }

  if (isStillToDraw) {
    return onReading !== undefined ? null : (
      <SplashScreenWithBrand
        label={say('screens.libraryBrowser.readingYourLibrary')}
        hasMark={true}
        marksPlace="valence-mark"
      />
    );
  }

  if (libraries.length === 0) {
    return (
      <EmptyState
        icon={FolderOpenIcon}
        title={say('common.noLibrariesYet')}
        detail={
          onAddLibrary === undefined
            ? say('common.askTheServerAdminToAdd')
            : say('common.addOneToGetStarted')
        }
        size="page"
        {...(onAddLibrary === undefined
          ? {}
          : { action: { label: say('common.addALibrary'), onPress: onAddLibrary } })}
      />
    );
  }

  if (watchable.length === 0) {
    const hasMusic = libraries.some((entry) => entry.kind === 'music');

    return (
      <EmptyState
        icon={FolderOpenIcon}
        title={say('common.nothingToWatchYet')}
        detail={say('screens.libraryBrowser.thisServerHasNoFilmsOr')}
        size="page"
        {...(hasMusic
          ? {
              action: {
                label: say('screens.libraryBrowser.goToMusic'),
                onPress: () => {
                  go({ section: 'music' });
                },
              },
            }
          : {})}
      />
    );
  }

  const hasSheet = showsHero && heroItems.length > 0;

  return (
    <>
      <BackToTop />

      <motion.div initial={false} animate="shown" exit="gone" className="flex flex-col gap-8">
        {hasSheet ? (
          <Hero
            items={heroPicks}
            staysBehind
            onPlay={(media, startSeconds) => {
              if (showIdOf(media) === null) {
                start(media, startSeconds);
              } else {
                void playShow(media);
              }
            }}
            resumeFor={(mediaId) => {
              const media = heroPicks.find((one) => one.id === mediaId);

              return media === undefined || showIdOf(media) !== null
                ? null
                : resumeFor(progress, mediaId);
            }}
            onInspect={(media) => {
              if (media.seriesId !== null && onShow !== undefined) {
                onShow(media.seriesId);

                return;
              }

              onPlay(media);
            }}
            {...(onFeatureChange === undefined ? {} : { onFeatureChange })}
            {...(onPalette === undefined ? {} : { onPalette })}
          />
        ) : null}

        <section
          {...(hasSheet ? { 'data-meets-bar': '' } : {})}
          className={cn(
            'flex flex-col gap-5 px-4 sm:px-6',
            hasSheet ? 'valence-sheet relative z-10 pb-16 pt-2' : '',
          )}
        >
          {isHome ? <ScreenTimeLeft className="text-muted" /> : null}

          <AnimatePresence presenceAffectsLayout={false}>
            <motion.div key={appliedSearch} initial={false} animate="shown">
              {rails.length === 0 ? (
                <EmptyLibrary
                  search={appliedSearch}
                  libraryName={null}
                  hasContentElsewhere={heroItems.length > 0}
                  canManage={onAddLibrary !== undefined}
                  {...(onAddLibrary === undefined ? {} : { onManage: onAddLibrary })}
                />
              ) : (
                <div className="flex flex-col gap-10">
                  {isHome && !isKids && onShow !== undefined ? (
                    <ComingUp onOpenShow={onShow} />
                  ) : null}

                  <VirtualStack
                    count={drawnRails.length}
                    keyOf={(at) => drawnRails[at]?.id ?? at.toString()}
                    estimatedHeight={RAIL_HEIGHT}
                    gap={RAIL_GAP}
                  >
                    {(at) => {
                      const rail = drawnRails[at];
                      const heard = LISTENING_ROWS.find((row) => rail?.id === `${LISTENING}${row}`);

                      if (heard !== undefined) {
                        return <ListeningRow key={rail?.id} row={heard} />;
                      }

                      return rail === undefined ? null : (
                        <LibraryRail
                          key={rail.id}
                          rail={rail}
                          isHome={isHome}
                          drawsPosters={isHome && isKids}
                          progress={progress}
                          flagOf={flagOf}
                          onPlayFilm={start}
                          onPlayShow={playShowCard}
                          onInspect={inspect}
                          {...(onOpenShow === undefined ? {} : { onOpenShow: openShow })}
                          {...(isHome ? { onOpenRail: openRail } : {})}
                          {...(isHome && keepGenreOffHome !== null
                            ? { onKeepGenreOffHome: keepGenreOffHome }
                            : {})}
                          {...(isKept === undefined ? {} : { isKept })}
                          {...(onToggleKept === undefined ? {} : { onToggleKept: toggleKept })}
                          {...(onHide === undefined ? {} : { onHide: hide })}
                          {...(dismiss === null || rail.id !== RESUMING
                            ? {}
                            : { onDismiss: dismiss })}
                        />
                      );
                    }}
                  </VirtualStack>

                  {isHome && hasMore ? (
                    <div ref={setEnd} className="flex h-16 items-center justify-center">
                      {isReadingMore && isAtEnd ? (
                        <Spinner
                          size="sm"
                          label={say('screens.libraryBrowser.findingMoreToWatch')}
                        />
                      ) : null}
                    </div>
                  ) : null}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </motion.div>
    </>
  );
};

LibraryBrowser.displayName = 'LibraryBrowser';

export { LibraryBrowser };
