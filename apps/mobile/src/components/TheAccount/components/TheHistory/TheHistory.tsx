import { useMemo } from 'react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, StyleSheet, View } from 'react-native';
import { formatDuration } from '@ValenceCore/functions/formatDuration';
import { describeReadingPlace } from '@ValenceClient/books/describeReadingPlace';
import { readingFractionOf } from '@ValenceClient/books/readingFractionOf';
import { nameTheNextEpisode } from '@ValenceClient/playback/nameTheNextEpisode';
import { bookCoverUrl, forgetReading } from '@ValenceClient/books/fetchBooks';
import { describeWhen } from '@ValenceClient/history/describeWhen';
import { forgetHistory } from '@ValenceClient/history/fetchHistory';
import { forgetTitleInPlace } from '@ValenceClient/history/forgetTitleInPlace';
import { groupHistory } from '@ValenceClient/history/groupHistory';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { interleaveHistory } from '@ValenceClient/history/interleaveHistory';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { Button } from '@ValenceMobile/components/Button/Button';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { byMediaId } from '@ValenceClient/playback/watchProgress';
import { resumeFor } from '@ValenceClient/playback/resumeFor';
import { AHistoryCard } from '@ValenceMobile/components/TheAccount/components/TheHistory/components/AHistoryCard/AHistoryCard';
import type { TheHistoryProps } from './TheHistory.types';
import type { BookReading } from '@ValenceContracts/schemas/Book';
import { say } from '@ValenceI18n/say';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';

const styles = StyleSheet.create({ cards: { gap: 10 } });

/**
 * What this viewer has watched and read, newest first, as the web's history panel lists it — a page
 * of viewings at a time, with the books read in the same span among them — each on a card as a
 * request is, with its poster, how far through it is, and a button to carry on where it was left
 * or start it again; and a way to forget any one of it or all of it, the last asked first, since it
 * cannot be undone. A film stands once however often it was watched, and a programme once at the
 * episode watched last, and forgetting one forgets every viewing of it. Forgetting a book takes it
 * off the shelf of what is being read, too.
 *
 * @param onWatch - Told to play something, and from where.
 * @param onRead - Told to open a book to carry on reading it.
 */
const TheHistory = ({ onWatch, onRead }: TheHistoryProps) => {
  const cache = useQueryClient();
  const colours = useTheColours();
  const history = useInfiniteQuery(viewingQueries.history());
  const reading = useQuery(bookQueries.reading());
  const watched = useQuery(viewingQueries.progress());
  const progress = useMemo(() => byMediaId(watched.data ?? []), [watched.data]);
  const titles = useMemo(() => groupHistory(history.data?.pages.flat() ?? []), [history.data]);
  const titleOf = useMemo(() => new Map(titles.map((title) => [title.latest.id, title])), [titles]);
  const entries = useMemo(
    () =>
      interleaveHistory(
        titles.map((title) => title.latest),
        reading.data ?? [],
        history.hasNextPage,
      ),
    [titles, reading.data, history.hasNextPage],
  );
  const canForgetTitle = useServerHas('history.forgetTitle') === true;
  const now = new Date();

  const reread = async () => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: viewingQueries.history().queryKey }),
      cache.invalidateQueries({ queryKey: bookQueries.reading().queryKey }),
    ]);
  };

  /**
   * Forgets one book, taking it off the list straight away and putting it back if the server says no.
   *
   * @param bookId - The book.
   */
  const forgetABook = async (bookId: string) => {
    cache.setQueryData(bookQueries.reading().queryKey, (held: BookReading[] | undefined) =>
      held?.filter((one) => one.book.id !== bookId),
    );

    if (!(await forgetReading(bookId))) {
      await cache.invalidateQueries({ queryKey: bookQueries.reading().queryKey });
    }
  };

  const forgetEverything = () => {
    Alert.alert(
      say('phone.theAccount.theHistory.forgetEverythingYouHaveWatchedAnd'),
      say('phone.theAccount.theHistory.yourHistoryIsClearedAndEvery'),
      [
        { text: say('common.keepIt'), style: 'cancel' },
        {
          text: say('common.forgetEverything'),
          style: 'destructive',
          onPress: () => {
            void Promise.allSettled([forgetHistory(), forgetReading()]).then(([watched, read]) => {
              if (watched.status === 'rejected' || read.status === 'rejected' || !read.value) {
                Alert.alert(say('client.history.fetchHistory.yourHistoryCouldNotBeCleared'));
              }

              return reread();
            });
          },
        },
      ],
    );
  };

  /**
   * Asks before forgetting one thing, since it cannot be undone.
   *
   * @param name - What it is.
   * @param forget - Forgets it.
   */
  const askToForget = (name: string, forget: () => void) => {
    Alert.alert(
      say('common.forgetTitle', { title: name }),
      say('phone.theAccount.theHistory.itIsTakenOffYourHistory'),
      [
        { text: say('common.keepIt'), style: 'cancel' },
        { text: say('common.forget'), style: 'destructive', onPress: forget },
      ],
    );
  };

  if (history.isPending || reading.isPending) {
    return <ASpinner colour={colours.textMuted} />;
  }

  if (history.isError) {
    return (
      <Words tone="danger">{say('phone.theAccount.theHistory.yourHistoryCouldNotBeRead')}</Words>
    );
  }

  if (entries.length === 0) {
    return <Words tone="muted">{say('phone.theAccount.theHistory.nothingWatchedOrReadYet')}</Words>;
  }

  return (
    <>
      <View style={styles.cards}>
        {entries.map((entry) => {
          if (entry.kind === 'reading') {
            const { book } = entry.reading;
            const name = book.title;

            return (
              <AHistoryCard
                key={`book-${book.id}`}
                name={name}
                under={entry.reading.chapterTitle}
                said={[
                  describeWhen(entry.at, now),
                  entry.reading.isFinished
                    ? say('common.finished')
                    : describeReadingPlace(entry.reading),
                ].join(' · ')}
                artwork={book.hasCover ? onThisServer(bookCoverUrl(book.id)) : null}
                fraction={entry.reading.isFinished ? null : readingFractionOf(entry.reading)}
                action={
                  entry.reading.isFinished ? say('common.read') : say('common.continueReading')
                }
                onAction={() => {
                  onRead(book.id);
                }}
                onForget={() => {
                  askToForget(name, () => {
                    void forgetABook(book.id);
                  });
                }}
              />
            );
          }

          const { viewing } = entry;
          const name = viewing.seriesTitle ?? viewing.title ?? say('common.something');
          const kept = progress.get(viewing.mediaItemId);
          const resumeAt = resumeFor(progress, viewing.mediaItemId);

          return (
            <AHistoryCard
              key={viewing.id}
              name={name}
              under={
                viewing.seriesTitle === null || viewing.title === null
                  ? null
                  : nameTheNextEpisode({
                      title: viewing.title,
                      seasonNumber: viewing.seasonNumber,
                      episodeNumber: viewing.episodeNumber,
                    })
              }
              said={[
                describeWhen(entry.at, now),
                say('common.durationWatched', {
                  duration: formatDuration(viewing.secondsWatched),
                }),
                viewing.isFinished ? say('common.finished') : null,
              ]
                .filter((part) => part !== null)
                .join(' · ')}
              artwork={onThisServer(`/api/media/${viewing.mediaItemId}/image/poster`)}
              fraction={
                resumeAt === null || kept === undefined
                  ? null
                  : kept.positionSeconds / kept.durationSeconds
              }
              action={resumeAt === null ? say('common.play') : say('common.resume')}
              onAction={() => {
                onWatch(viewing.mediaItemId, resumeAt ?? 0);
              }}
              onForget={() => {
                askToForget(name, () => {
                  const title = titleOf.get(viewing.id);

                  if (title !== undefined) {
                    void forgetTitleInPlace(cache, title, canForgetTitle);
                  }
                });
              }}
            />
          );
        })}
      </View>

      {history.hasNextPage ? (
        <Button
          tone="quiet"
          isBusy={history.isFetchingNextPage}
          onPress={() => {
            void history.fetchNextPage();
          }}
        >
          {say('common.showMore')}
        </Button>
      ) : (
        <Words size="small" tone="muted">
          {say('phone.theAccount.theHistory.viewingsAreForgottenAutomaticallyAfterA')}
        </Words>
      )}

      <Button tone="ghost" isWide isDestructive onPress={forgetEverything}>
        {say('common.forgetEverything')}
      </Button>
    </>
  );
};

TheHistory.displayName = 'TheHistory';

export { TheHistory };
