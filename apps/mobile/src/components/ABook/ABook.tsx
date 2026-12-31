import { useState } from "react";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { Headphones, Share } from "@keyline-icons/react-native";
import {
  BookOpen as BookOpenFilled,
  Headphones as HeadphonesFilled,
} from "@keyline-icons/react-native/fill";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { describeReadingPlace } from "@ValenceClient/books/describeReadingPlace";
import { chaptersOf } from "@ValenceClient/books/createAudiobookPlayer";
import { describeLength } from "@ValenceClient/books/describeLength";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { listenLabel } from "@ValenceClient/books/listenLabel";
import { startListening } from "@ValenceClient/books/startListening";
import { stillListening } from "@ValenceClient/books/stillListening";
import { tracksOf } from "@ValenceClient/books/tracksOf";
import { useAudiobookCoverShape } from "@ValenceClient/books/useAudiobookCoverShape";
import { thePhonesAudiobookPlayer } from "@ValenceMobile/books/thePhonesAudiobookPlayer";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { AShareSheet } from "@ValenceMobile/components/AShareSheet/AShareSheet";
import { ADownloadToListen } from "@ValenceMobile/components/ADownloadToListen/ADownloadToListen";
import { Screen } from "@ValenceMobile/components/Screen/Screen";
import { Button } from "@ValenceMobile/components/Button/Button";
import { ABookHead } from "@ValenceMobile/components/ABookHead/ABookHead";
import { ABookCover } from "@ValenceMobile/components/ABookCover/ABookCover";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { AHairline } from "@ValenceMobile/components/AHairline/AHairline";
import { ABookAbout } from "@ValenceMobile/components/ABookAbout/ABookAbout";
import { APlayButton } from "@ValenceMobile/components/APlayButton/APlayButton";
import { ARising } from "@ValenceMobile/components/ARising/ARising";
import { ARoundAction } from "@ValenceMobile/components/ARoundAction/ARoundAction";
import { ATintedGround } from "@ValenceMobile/components/ATintedGround/ATintedGround";
import { usePictureTint } from "@ValenceMobile/hooks/usePictureTint";
import { GROUND } from "@ValenceMobile/theme/GROUND";
import { TheStars } from "@ValenceMobile/components/TheStars/TheStars";
import { Words } from "@ValenceMobile/components/Words/Words";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { useIsShortScreen } from "@ValenceMobile/hooks/useIsShortScreen";
import type { ShareSubject } from "@ValenceClient/sharing/newShareFor.types";
import { isAudiobookFormat } from "@ValenceContracts/schemas/Book";
import type { ReadingProgress } from "@ValenceContracts/schemas/Book";
import { TheChaptersToHear } from "@ValenceMobile/components/ABook/components/TheChaptersToHear/TheChaptersToHear";
import type { ABookProps } from "@ValenceMobile/components/ABook/ABook.types";
import { t } from "@ValenceI18n/t";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { APluginPanels } from "@ValenceMobile/components/APluginPanels/APluginPanels";

const SIDE = 340;

const BETWEEN = 48;

const REST_AT_LEAST = 420;

const COVER_TALL_AT_MOST = 0.4;

const SHORT_COVER_SHARE = 0.38;

const styles = StyleSheet.create({
  actions: { flexDirection: "row", justifyContent: "space-evenly" },
  chapter: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 10 },
  chapters: { gap: 2 },
  about: { gap: 16 },
  doing: { gap: 16 },
  going: { gap: 10 },
  headline: { alignItems: "center", gap: 8 },
  short: { alignItems: "center", flexDirection: "row", gap: 20 },
  shortSaid: { flex: 1, gap: 6 },
  named: { alignItems: "center", gap: 24 },
  said: { alignItems: "center", gap: 6 },
  side: { gap: 24 },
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
    return t("common.read");
  }

  if (read.fraction !== null) {
    return t("common.percentRead", { percent: Math.round(read.fraction * 100).toString() });
  }

  const page = (read.pageNumber ?? 0) + 1;

  return pageCount === null
    ? t("phone.aBook.pagePage", { page: page.toString() })
    : t("phone.aBook.pagePageOfPageCount", {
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
 * On a screen wide enough, as a tablet's is, the cover, what the book is and the ways in are held
 * still in a column of their own while its chapters, what it is about and its stars scroll beside
 * it. On a screen too short for the cover to head the page, as a folded Duo's, the cover stands
 * beside what the book is instead. Its download sits with its other round actions.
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
  const mayShare = useWhatIMayDo().may("sharing.link") && !isKids;
  const read = useQuery(bookQueries.one(bookId));
  const progress = useQuery(bookQueries.progress(bookId));
  const reading = useQuery(bookQueries.reading());
  const hasAudio = read.data?.book.hasAudio === true;
  const tint = usePictureTint(
    read.data?.book.hasCover === true ? onThisServer(bookCoverUrl(bookId, "small")) : null,
  );
  const heard = useQuery({ ...bookQueries.listeningPlace(bookId), enabled: hasAudio });
  const listening = useQuery({ ...bookQueries.listening(), enabled: hasAudio });
  const [sharing, setSharing] = useState<ShareSubject | null>(null);
  const heardShape = useAudiobookCoverShape(
    read.data === undefined || read.data === null ? [] : [read.data.book],
  );
  const { width, height } = useWindowDimensions();
  const isSideBySide = width - SCREEN_EDGE_DRAWN * 2 >= SIDE + BETWEEN + REST_AT_LEAST;
  const isShort = useIsShortScreen();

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
        <Words tone="danger">{t("common.thatBookCouldNotBeRead")}</Words>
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
  const listenToIt = () => {
    void startListening(detail, thePhonesAudiobookPlayer()).then(onListen);
  };
  const byline =
    book.authors === null || book.authors.length === 0 ? null : book.authors.join(", ");
  const details = [
    book.year === null ? null : book.year.toString(),
    ordered.length > 1 ? t("common.count.chapters", { count: ordered.length }) : null,
    tracks.length === 0
      ? null
      : describeLength(tracks.reduce((all, track) => all + track.durationSeconds, 0)),
    ordered.length === 0 && toHear.length > 1
      ? t("common.count.chapters", { count: toHear.length })
      : null,
  ].filter((fact) => fact !== null);
  const facts = byline === null ? details : [byline, ...details];
  const places = [
    where === null ? null : isFinished ? t("common.finished") : describeReadingPlace(where),
    partway === undefined ? null : partway.detail,
  ].filter((place) => place !== null);

  const cover = book.hasCover ? onThisServer(bookCoverUrl(book.id)) : null;
  const isReadable = ordered.length > 0;
  const isSquare = !isReadable && hasAudio && heardShape === "square";
  const coverTall = height * COVER_TALL_AT_MOST;

  const primary = isReadable ? (
    <APlayButton
      icon={BookOpenFilled}
      says={
        isStarted
          ? t("common.continueReading")
          : isFinished
            ? t("common.readAgain")
            : t("common.read")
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
    <APlayButton icon={HeadphonesFilled} says={listenLabel(heard.data)} onPress={listenToIt} />
  ) : (
    <Words tone="muted" isCentred>
      {t("common.nothingInThisBookYetScanning")}
    </Words>
  );

  const listenAction =
    isReadable && hasAudio ? (
      <ARoundAction icon={Headphones} says={listenLabel(heard.data)} onPress={listenToIt} />
    ) : null;

  const shareAction = mayShare ? (
    <ARoundAction
      icon={Share}
      says={t("common.share")}
      onPress={() => {
        setSharing({ kind: "book", book });
      }}
    />
  ) : null;

  const downloadAction = hasAudio ? (
    <ADownloadToListen
      isRound
      kind="audiobook"
      id={book.id}
      title={book.title}
      tracks={[]}
      toKeep={() => ({ kind: "audiobook", detail })}
    />
  ) : null;

  const headline = (
    <ARising>
      <View style={styles.headline}>
        {facts.length === 0 ? null : (
          <Words size="lead" tone="muted" isCentred>
            {facts.join(" · ")}
          </Words>
        )}
        {places.map((place) => (
          <Words key={place} tone="muted" isCentred>
            {place}
          </Words>
        ))}
      </View>
    </ARising>
  );

  const shortHead = (
    <ARising>
      <View style={styles.short}>
        <ABookCover
          title={book.title}
          cover={cover}
          wide={(width - SCREEN_EDGE_DRAWN * 2) * SHORT_COVER_SHARE}
          isSquare={isSquare}
        />
        <View style={styles.shortSaid}>
          <Words size="heading" lines={3}>
            {book.title}
          </Words>
          {facts.length === 0 ? null : <Words tone="muted">{facts.join(" · ")}</Words>}
          {places.map((place) => (
            <Words key={place} size="small" tone="muted">
              {place}
            </Words>
          ))}
        </View>
      </View>
    </ARising>
  );

  const doing = (
    <ARising turn={1}>
      <View style={styles.doing}>
        {primary}
        <View style={styles.actions}>
          {listenAction}
          {shareAction}
          {downloadAction}
        </View>
      </View>
    </ARising>
  );

  const hasChapters = ordered.length > 1 || toHear.length > 1;

  const chapterLists = (
    <>
      {ordered.length > 1 ? (
        <View style={styles.chapters}>
          <Words size="heading">{t("common.chapters")}</Words>
          {ordered.map((chapter) => {
            const note = [
              chapter.pageCount === null
                ? null
                : t("common.count.pages", { count: chapter.pageCount }),
              howFarInto(held.get(chapter.id), chapter.pageCount),
            ]
              .filter((part) => part !== null)
              .join(" · ");

            return (
              <Button
                key={chapter.id}
                tone="bare"
                label={t("common.readTitle", { title: chapter.title })}
                onPress={() => {
                  onRead(book.id, chapter.id, false);
                }}
              >
                <View style={styles.chapter}>
                  <View style={styles.title}>
                    <Words lines={1}>{`${chapter.number.toString()}. ${chapter.title}`}</Words>
                    {note === "" ? null : (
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
            {ordered.length > 1 ? t("phone.aBook.audiobookChapters") : t("common.chapters")}
          </Words>
          <TheChaptersToHear
            book={book}
            tracks={tracks}
            saved={heard.data ?? null}
            onListen={onListen}
          />
        </View>
      ) : null}
    </>
  );

  const about = (
    <ABookAbout
      bookId={book.id}
      title={book.title}
      author={book.authors?.[0] ?? null}
      overview={book.overview}
      rating={<TheStars subject={{ bookId: book.id }} isInline />}
      {...(onAskAbout === undefined ? {} : { onAsk: onAskAbout })}
    />
  );

  const afterAbout = <APluginPanels on="book" subjectId={bookId} />;

  const rest = (
    <>
      {chapterLists}
      {hasChapters ? <AHairline /> : null}
      <View style={styles.about}>
        <Words size="heading">{t("common.about")}</Words>
        {about}
      </View>
      {afterAbout}
    </>
  );

  const sharingSheet = (
    <AShareSheet
      subject={sharing}
      onClose={() => {
        setSharing(null);
      }}
    />
  );

  if (isSideBySide) {
    return (
      <GROUND.Provider value={tint}>
        <Screen
          scrolls
          title={book.title}
          onBack={onBack}
          aside={{
            apart: BETWEEN,
            wide: SIDE,
            drawn: (
              <View style={styles.side}>
                <ARising>
                  <View style={styles.named}>
                    <ABookCover
                      title={book.title}
                      cover={cover}
                      wide={Math.min(SIDE, isSquare ? coverTall : (coverTall * 2) / 3)}
                      isSquare={isSquare}
                    />
                    <View style={styles.said}>
                      <Words size="title" lines={3} isCentred>
                        {book.title}
                      </Words>
                      {byline === null ? null : (
                        <Words size="lead" lines={2} isCentred>
                          {byline}
                        </Words>
                      )}
                      {details.length === 0 ? null : (
                        <Words size="small" tone="muted" isCentred>
                          {details.join(" · ")}
                        </Words>
                      )}
                    </View>
                  </View>
                </ARising>
                <ARising turn={1}>
                  <View style={styles.going}>
                    {primary}
                    {places.map((place) => (
                      <Words key={place} size="small" tone="muted" isCentred>
                        {place}
                      </Words>
                    ))}
                  </View>
                </ARising>
                <ARising turn={2}>
                  <View style={styles.actions}>
                    {listenAction}
                    {shareAction}
                    {downloadAction}
                  </View>
                </ARising>
              </View>
            ),
          }}
          {...(tint === null ? {} : { behind: <ATintedGround tint={tint} /> })}
        >
          {rest}
          {sharingSheet}
        </Screen>
      </GROUND.Provider>
    );
  }

  return (
    <GROUND.Provider value={tint}>
      <Screen
        scrolls
        title={book.title}
        onBack={onBack}
        {...(isShort
          ? {}
          : {
              head: (
                <ABookHead
                  title={book.title}
                  cover={cover}
                  isSquare={isSquare}
                  {...(tint === null ? {} : { ground: tint })}
                />
              ),
            })}
        {...(tint === null ? {} : { behind: <ATintedGround tint={tint} /> })}
      >
        {isShort ? shortHead : headline}
        {doing}
        <AHairline />
        {rest}
        {sharingSheet}
      </Screen>
    </GROUND.Provider>
  );
};

ABook.displayName = "ABook";

export { ABook };
