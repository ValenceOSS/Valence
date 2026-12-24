import { History as HistoryIcon, Bin as BinIcon } from '@keyline-icons/react';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { useMemo, useState } from 'react';
import { VirtualGrid } from '@ValenceLabs/core/components/VirtualGrid/VirtualGrid';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { forgetHistory } from '@ValenceClient/history/fetchHistory';
import { forgetTitleInPlace } from '@ValenceClient/history/forgetTitleInPlace';
import { groupHistory } from '@ValenceClient/history/groupHistory';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { bookCoverUrl, forgetReading } from '@ValenceClient/books/fetchBooks';
import { describeWhen } from '@ValenceClient/history/describeWhen';
import { interleaveHistory } from '@ValenceClient/history/interleaveHistory';
import { describeReadingPlace } from '@ValenceClient/books/describeReadingPlace';
import { readingFractionOf } from '@ValenceClient/books/readingFractionOf';
import { nameTheNextEpisode } from '@ValenceClient/playback/nameTheNextEpisode';
import type { BookReading } from '@ValenceContracts/schemas/Book';
import type { Viewing } from '@ValenceContracts/schemas/Viewing';
import type { HistoryPanelProps } from './HistoryPanel.types';
import { say } from '@ValenceI18n/say';
import { useShell } from '@ValenceClient/shell/useShell';
import { useNavigate } from '@tanstack/react-router';
import { isAudiobookFormat } from '@ValenceContracts/schemas/Book';
import { usePlace } from '@ValenceScreens/navigation/usePlace';
import { resumeFor } from '@ValenceClient/playback/resumeFor';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { HistoryRow } from '@ValenceScreens/components/HistoryPanel/components/HistoryRow/HistoryRow';
import { failed } from '@ValenceLabs/core/components/Toast/failed';

const ONE_ACROSS = 100_000;
const ROW_HEIGHT = 108;

/**
 * Names something in the history that has since left the library, since a viewing outlives the file
 * it was of — the alternative is a row saying nothing at all.
 *
 * @param viewing - The viewing as recorded.
 * @returns What to call it.
 */
const nameOf = (viewing: Viewing): string => viewing.title ?? say('common.noLongerInTheLibrary');

/**
 * What this profile has watched and read, most recent first, drawn as the phone draws it: each with
 * its poster or cover, the programme or book with the episode or chapter under it, when and how
 * much, and the play button a title's card carries: where it carries on from, with Start again beside it.
 * A film stands once however often it was watched, and a programme once at the episode watched last,
 * as the television lists them. Each is removable, every viewing of it at once, since a history
 * somebody cannot edit is a history they will not want. A book appears once, at the last time it was
 * opened, with how far into it somebody got: one part read carries on where it was left or starts
 * again from its first chapter, and one finished is read again from the start.
 *
 * @param now - What to treat as now, so the grouping can be tested.
 */
const HistoryPanel = ({ now }: HistoryPanelProps) => {
  const [isClearing, setIsClearing] = useState(false);
  const cache = useQueryClient();
  const { progress, setStartOverride } = useShell();
  const { go } = usePlace();
  const navigate = useNavigate();

  const asked = useInfiniteQuery(viewingQueries.history());
  const reading = useQuery(bookQueries.reading());

  const viewings = useMemo(() => (asked.data?.pages ?? []).flat(), [asked.data]);
  const isReading = asked.isPending || reading.isPending;
  const hasMore = asked.hasNextPage;
  const titles = useMemo(() => groupHistory(viewings), [viewings]);
  const titleOf = useMemo(() => new Map(titles.map((title) => [title.latest.id, title])), [titles]);
  const entries = useMemo(
    () =>
      interleaveHistory(
        titles.map((title) => title.latest),
        reading.data ?? [],
        hasMore,
      ),
    [hasMore, reading.data, titles],
  );
  const canForgetTitle = useServerHas('history.forgetTitle') === true;

  const readMore = async () => {
    await asked.fetchNextPage();
  };

  const readFromTheStart = async (bookId: string) => {
    const book = await cache.fetchQuery(bookQueries.one(bookId)).catch(() => null);
    const first = (book?.chapters ?? [])
      .filter((chapter) => !isAudiobookFormat(chapter.format))
      .sort((one, other) => one.number - other.number)[0];

    if (first === undefined) {
      failed(say('common.thatBookCouldNotBeRead'));

      return;
    }

    void navigate({ to: '/read/$bookId', params: { bookId }, search: { chapter: first.id } });
  };

  const forgetABook = async (bookId: string) => {
    cache.setQueryData(bookQueries.reading().queryKey, (held: BookReading[] | undefined) =>
      held?.filter((one) => one.book.id !== bookId),
    );

    if (!(await forgetReading(bookId))) {
      await cache.invalidateQueries({ queryKey: bookQueries.reading().queryKey });
    }
  };

  const forgetTheLot = async () => {
    setIsClearing(true);

    const [watched, read] = await Promise.allSettled([forgetHistory(), forgetReading()]);

    if (watched.status === 'rejected' || read.status === 'rejected' || !read.value) {
      failed(say('client.history.fetchHistory.yourHistoryCouldNotBeCleared'));
    }

    await cache.invalidateQueries({ queryKey: viewingQueries.history().queryKey });
    await cache.invalidateQueries({ queryKey: bookQueries.reading().queryKey });
    setIsClearing(false);
  };

  if (isReading) {
    return <Spinner center="area" label={say('screens.historyPanel.readingYourHistory')} />;
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={HistoryIcon}
        title={say('screens.historyPanel.nothingYetWhatYouWatchAnd')}
        size="compact"
      />
    );
  }

  return (
    <div className="flex flex-col">
      <VirtualGrid
        label={say('common.watchHistory')}
        count={entries.length}
        leastCardWidth={ONE_ACROSS}
        rowHeight={ROW_HEIGHT}
        gap={0}
      >
        {(at) => {
          const entry = entries[at];

          if (entry === undefined) {
            return null;
          }

          const when = describeWhen(entry.at, now ?? new Date());

          if (entry.kind === 'reading') {
            const { book } = entry.reading;

            return (
              <HistoryRow
                key={`book-${book.id}`}
                name={book.title}
                under={
                  entry.reading.chapterTitle === book.title ? null : entry.reading.chapterTitle
                }
                said={
                  entry.reading.isFinished
                    ? when
                    : [when, describeReadingPlace(entry.reading)].join(' · ')
                }
                isFinished={entry.reading.isFinished}
                artwork={book.hasCover ? bookCoverUrl(book.id) : null}
                carryOn={{
                  label: entry.reading.isFinished
                    ? say('common.read')
                    : say('common.continueReading'),
                  fraction: entry.reading.isFinished ? null : readingFractionOf(entry.reading),
                  onPlay: () => {
                    if (entry.reading.isFinished) {
                      void readFromTheStart(book.id);
                    } else {
                      void navigate({ to: '/read/$bookId', params: { bookId: book.id } });
                    }
                  },
                  ...(entry.reading.isFinished
                    ? {}
                    : {
                        onStartAgain: () => {
                          void readFromTheStart(book.id);
                        },
                      }),
                }}
                onForget={() => {
                  void forgetABook(book.id);
                }}
              />
            );
          }

          const { viewing } = entry;
          const name = viewing.seriesTitle ?? nameOf(viewing);
          const kept = progress.get(viewing.mediaItemId);
          const resumeAt = resumeFor(progress, viewing.mediaItemId);

          return (
            <HistoryRow
              key={viewing.id}
              name={name}
              under={
                viewing.seriesTitle === null
                  ? null
                  : nameTheNextEpisode({
                      title: nameOf(viewing),
                      seasonNumber: viewing.seasonNumber,
                      episodeNumber: viewing.episodeNumber,
                    })
              }
              said={[
                when,
                viewing.secondsWatched < 1
                  ? null
                  : say('common.durationWatched', {
                      duration: formatDuration(viewing.secondsWatched),
                    }),
              ]
                .filter((part) => part !== null)
                .join(' · ')}
              isFinished={viewing.isFinished}
              artwork={
                viewing.title === null
                  ? null
                  : artworkUrl(viewing.mediaItemId, 'poster', {
                      isOfTitle: viewing.seriesTitle !== null,
                      size: 'small',
                    })
              }
              carryOn={{
                label:
                  resumeAt === null
                    ? say('common.play')
                    : say('common.resumeFromResume', { resume: formatDuration(resumeAt) }),
                fraction:
                  resumeAt === null || kept === undefined
                    ? null
                    : kept.positionSeconds / kept.durationSeconds,
                onPlay: () => {
                  setStartOverride({
                    mediaId: viewing.mediaItemId,
                    seconds: Math.floor(resumeAt ?? 0),
                  });
                  go({ playing: viewing.mediaItemId, account: null });
                },
                ...(resumeAt === null
                  ? {}
                  : {
                      onStartAgain: () => {
                        setStartOverride({ mediaId: viewing.mediaItemId, seconds: 0 });
                        go({ playing: viewing.mediaItemId, account: null });
                      },
                    }),
              }}
              onForget={() => {
                const title = titleOf.get(viewing.id);

                if (title !== undefined) {
                  void forgetTitleInPlace(cache, title, canForgetTitle);
                }
              }}
            />
          );
        }}
      </VirtualGrid>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
        {hasMore ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              void readMore();
            }}
          >
            {say('common.showMore')}
          </Button>
        ) : (
          <p className="text-xs text-muted">
            {say('screens.historyPanel.viewingsAreForgottenAutomaticallyAfterA')}
          </p>
        )}

        <Button
          variant="ghost"
          size="sm"
          disabled={isClearing}
          className="ms-auto"
          onClick={() => {
            void forgetTheLot();
          }}
        >
          {say('common.forgetEverything')}
          <Icon of={BinIcon} size={16} />
        </Button>
      </div>
    </div>
  );
};

HistoryPanel.displayName = 'HistoryPanel';

export { HistoryPanel };
