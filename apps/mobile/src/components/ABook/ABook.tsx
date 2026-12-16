import { useState } from 'react';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { Headphones, Share } from '@keyline-icons/react-native';
import {
  BookOpen as BookOpenFilled,
  Headphones as HeadphonesFilled,
} from '@keyline-icons/react-native/fill';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { describeReadingPlace } from '@ValenceClient/books/describeReadingPlace';
import { chaptersOf } from '@ValenceClient/books/createAudiobookPlayer';
import { describeLength } from '@ValenceClient/books/describeLength';
import { bookCoverUrl } from '@ValenceClient/books/fetchBooks';
import { listenLabel } from '@ValenceClient/books/listenLabel';
import { startAtChapter } from '@ValenceClient/books/startAtChapter';
import { startListening } from '@ValenceClient/books/startListening';
import { stillListening } from '@ValenceClient/books/stillListening';
import { tracksOf } from '@ValenceClient/books/tracksOf';
import { useChapterPlaying } from '@ValenceClient/books/useChapterPlaying';
import { thePhonesAudiobookPlayer } from '@ValenceMobile/books/thePhonesAudiobookPlayer';
import { bookQueries } from '@ValenceClient/query/bookQueries';
import { AShareSheet } from '@ValenceMobile/components/AShareSheet/AShareSheet';
import { ADownloadToListen } from '@ValenceMobile/components/ADownloadToListen/ADownloadToListen';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { Button } from '@ValenceMobile/components/Button/Button';
import { ABookHead } from '@ValenceMobile/components/ABookHead/ABookHead';
import { AHairline } from '@ValenceMobile/components/AHairline/AHairline';
import { ABookAbout } from '@ValenceMobile/components/ABookAbout/ABookAbout';
import { APlayButton } from '@ValenceMobile/components/APlayButton/APlayButton';
import { ARising } from '@ValenceMobile/components/ARising/ARising';
import { ARoundAction } from '@ValenceMobile/components/ARoundAction/ARoundAction';
import { ATintedGround } from '@ValenceMobile/components/ATintedGround/ATintedGround';
import { usePictureTint } from '@ValenceMobile/hooks/usePictureTint';
import { GROUND } from '@ValenceMobile/theme/GROUND';
import { TheStars } from '@ValenceMobile/components/TheStars/TheStars';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useTheBook } from '@ValenceMobile/hooks/useTheBook';
import { onThisServer } from '@ValenceMobile/platform/onThisServer';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { ShareSubject } from '@ValenceClient/sharing/newShareFor.types';
import { isAudiobookFormat } from '@ValenceContracts/schemas/Book';
import type { ReadingProgress } from '@ValenceContracts/schemas/Book';
import { AChapterToHear } from './components/AChapterToHear/AChapterToHear';
import type { ABookProps } from './ABook.types';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { sayCount } from '@ValenceI18n/sayCount';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { APluginPanels } from '@ValenceMobile/components/APluginPanels/APluginPanels';

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'space-evenly' },
  chapter: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 10 },
  chapters: { gap: 2 },
  doing: { gap: 16 },
  headline: { alignItems: 'center', gap: 8 },
  title: { flex: 1, gap: 2 },
});

/**
 * How far somebody has read into one chapter, said shortly.
 *
 * @param read - What was recorded of it, if anything.
 * @param pageCount - How many pages it has, where it has pages.
 * @returns What to say, or nothing where it has not been opened.
 */
const howFarInto = (read: ReadingProgress | undefined, pageCount: number | null): string | null => {
  if (read === undefined) {
    return null;
  }

  if (read.isFinished) {
    return say('common.read');
  }

  if (read.fraction !== null) {
    return say('common.percentRead', { percent: Math.round(read.fraction * 100).toString() });
  }

  const page = (read.pageNumber ?? 0) + 1;

  return pageCount === null
    ? say('phone.aBook.pagePage', { page: page.toString() })
    : say('phone.aBook.pagePageOfPageCount', {
        page: page.toString(),
        pageCount: pageCount.toString(),
      });
};

/**
 * One book, as the web's book dialog shows it: its cover, who wrote it and when, how far this
 * profile has read, its stars, what it is about, and a way in — carrying on from where they stopped,
 * starting where nobody has, or starting again from the first page once it is finished, and a way
 * to share it, though never from a child's profile. A book of several chapters, as a series of
 * comics is, lists them in order, each with its number, how many pages it runs to and how far into
 * it somebody has read, and any can be opened from its start.
 *
 * A book there is to hear has a way to listen to it too, carrying on from where this profile left
 * off, and saying where that was; it leads where the book has nothing to read. Its chapters are
 * listed as an album's songs are, with how long each lasts and the one playing marked, and any can
 * be listened to from its start.
 *
 * @param bookId - Which book.
 * @param onRead - Told to open it, at a chapter somebody picked or where they left off.
 * @param onListen - Told once the book has started playing, to show the player.
 * @param onAskAbout - Told to open a book from its shelves to ask for.
 * @param onBack - Told somebody is done with it.
 */
const ABook = ({ bookId, onRead, onListen, onAskAbout, onBack }: ABookProps) => {
  const colours = useTheColours();
  const isKids = useIsWatchingKids();
  const mayShare = useWhatIMayDo().may('sharing.link') && !isKids;
  const read = useQuery(bookQueries.one(bookId));
  const progress = useQuery(bookQueries.progress(bookId));
  const reading = useQuery(bookQueries.reading());
  const hasAudio = read.data?.book.hasAudio === true;
  const tint = usePictureTint(
    read.data?.book.hasCover === true ? onThisServer(bookCoverUrl(bookId, 'small')) : null,
  );
  const heard = useQuery({ ...bookQueries.listeningPlace(bookId), enabled: hasAudio });
  const listening = useQuery({ ...bookQueries.listening(), enabled: hasAudio });
  const [sharing, setSharing] = useState<ShareSubject | null>(null);
  const hearing = useTheBook();
  const chapterPlaying = useChapterPlaying(thePhonesAudiobookPlayer());

  if (read.isPending) {
    return (
      <Screen centres onBack={onBack}>
        <ASpinner colour={colours.textMuted} />
      </Screen>
    );
  }

  if (read.data === undefined || read.data === null) {
    return (
      <Screen centres onBack={onBack}>
        <Words tone="danger">{say('common.thatBookCouldNotBeRead')}</Words>
      </Screen>
    );
  }

  const detail = read.data;
  const { book, chapters } = detail;
  const held = new Map((progress.data ?? []).map((one) => [one.chapterId, one]));
  const where = (reading.data ?? []).find((one) => one.book.id === bookId) ?? null;
  const isStarted = where !== null && !where.isFinished;
  const isFinished = where?.isFinished === true;
  const ordered = chapters
    .filter((chapter) => !isAudiobookFormat(chapter.format))
    .sort((one, other) => one.number - other.number);
  const partway = stillListening(listening.data ?? []).find((one) => one.book.id === bookId);
  const tracks = tracksOf(chapters);
  const toHear = chaptersOf(tracks);
  const isThisBook = hearing.state.book?.id === bookId;
  const listenToIt = () => {
    void startListening(detail, thePhonesAudiobookPlayer()).then(onListen);
  };
  const facts = [
    book.authors === null || book.authors.length === 0 ? null : book.authors.join(', '),
    book.year === null ? null : book.year.toString(),
    ordered.length > 1 ? sayCount('common.count.chapters', ordered.length) : null,
    tracks.length === 0
      ? null
      : describeLength(tracks.reduce((all, track) => all + track.durationSeconds, 0)),
    ordered.length === 0 && toHear.length > 1
      ? sayCount('common.count.chapters', toHear.length)
      : null,
  ].filter((fact) => fact !== null);

  const cover = book.hasCover ? onThisServer(bookCoverUrl(book.id)) : null;
  const isReadable = ordered.length > 0;

  return (
    <GROUND.Provider value={tint}>
      <Screen
        scrolls
        title={book.title}
        onBack={onBack}
        head={
          <ABookHead
            title={book.title}
            cover={cover}
            {...(tint === null ? {} : { ground: tint })}
          />
        }
        {...(tint === null ? {} : { behind: <ATintedGround tint={tint} /> })}
      >
        <ARising>
          <View style={styles.headline}>
            {facts.length === 0 ? null : (
              <Words size="lead" tone="muted" isCentred>
                {facts.join(' · ')}
              </Words>
            )}
            {where === null ? null : (
              <Words tone="muted" isCentred>
                {isFinished ? say('common.finished') : describeReadingPlace(where)}
              </Words>
            )}
            {partway === undefined ? null : (
              <Words tone="muted" isCentred>
                {partway.detail}
              </Words>
            )}
          </View>
        </ARising>

        <ARising turn={1}>
          <View style={styles.doing}>
            {isReadable ? (
              <APlayButton
                icon={BookOpenFilled}
                says={
                  isStarted
                    ? say('common.continueReading')
                    : isFinished
                      ? say('common.readAgain')
                      : say('common.read')
                }
                watched={isStarted ? (where.fraction ?? null) : null}
                onPress={() => {
                  onRead(book.id, null, isFinished);
                }}
                {...(isStarted
                  ? {
                      onStartAgain: () => {
                        onRead(book.id, null, true);
                      },
                    }
                  : {})}
              />
            ) : hasAudio ? (
              <APlayButton
                icon={HeadphonesFilled}
                says={listenLabel(heard.data)}
                onPress={listenToIt}
              />
            ) : (
              <Words tone="muted" isCentred>
                {say('common.nothingInThisBookYetScanning')}
              </Words>
            )}

            <View style={styles.actions}>
              {isReadable && hasAudio ? (
                <ARoundAction
                  icon={Headphones}
                  says={listenLabel(heard.data)}
                  onPress={listenToIt}
                />
              ) : null}
              {mayShare ? (
                <ARoundAction
                  icon={Share}
                  says={say('common.share')}
                  onPress={() => {
                    setSharing({ kind: 'book', book });
                  }}
                />
              ) : null}
            </View>

            {hasAudio ? (
              <ADownloadToListen
                kind="audiobook"
                id={book.id}
                title={book.title}
                tracks={[]}
                toKeep={() => ({ kind: 'audiobook', detail })}
              />
            ) : null}
          </View>
        </ARising>

        <AHairline />

        <ABookAbout
          bookId={book.id}
          title={book.title}
          author={book.authors?.[0] ?? null}
          overview={book.overview}
          {...(onAskAbout === undefined ? {} : { onAsk: onAskAbout })}
        />

        <TheStars subject={{ bookId: book.id }} />

        {ordered.length > 1 ? (
          <View style={styles.chapters}>
            <Words size="heading">{say('common.chapters')}</Words>
            {ordered.map((chapter) => {
              const note = [
                chapter.pageCount === null
                  ? null
                  : sayCount('common.count.pages', chapter.pageCount),
                howFarInto(held.get(chapter.id), chapter.pageCount),
              ]
                .filter((part) => part !== null)
                .join(' · ');

              return (
                <Button
                  key={chapter.id}
                  tone="bare"
                  label={say('common.readTitle', { title: chapter.title })}
                  onPress={() => {
                    onRead(book.id, chapter.id, false);
                  }}
                >
                  <View style={styles.chapter}>
                    <View style={styles.title}>
                      <Words lines={1}>{`${chapter.number.toString()}. ${chapter.title}`}</Words>
                      {note === '' ? null : (
                        <Words size="small" tone="muted">
                          {note}
                        </Words>
                      )}
                    </View>
                  </View>
                </Button>
              );
            })}
          </View>
        ) : null}
        {toHear.length > 1 ? (
          <View style={styles.chapters}>
            <Words size="heading">
              {ordered.length > 1 ? say('phone.aBook.audiobookChapters') : say('common.chapters')}
            </Words>
            {toHear.map((chapter, at) => (
              <AChapterToHear
                key={`${at.toString()}:${chapter.title}`}
                title={chapter.title}
                at={at}
                lasts={chapter.bookEndSeconds - chapter.bookStartSeconds}
                isCurrent={isThisBook && at === chapterPlaying}
                onListen={(from) => {
                  startAtChapter(thePhonesAudiobookPlayer(), book, tracks, from);
                  onListen();
                }}
              />
            ))}
          </View>
        ) : null}
        <APluginPanels on="book" subjectId={bookId} />
        <AShareSheet
          subject={sharing}
          onClose={() => {
            setSharing(null);
          }}
        />
      </Screen>
    </GROUND.Provider>
  );
};

ABook.displayName = 'ABook';

export { ABook };
