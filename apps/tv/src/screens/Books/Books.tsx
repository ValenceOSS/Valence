import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { useQuery } from "@tanstack/react-query";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { stillListening } from "@ValenceClient/books/stillListening";
import { seriesIn } from "@ValenceClient/books/seriesIn";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { BookShelf } from "@ValenceTv/components/BookShelf/BookShelf";
import { BookTile } from "@ValenceTv/components/BookTile/BookTile";
import { useAudiobooks } from "@ValenceTv/books/useAudiobooks";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { useHandOff } from "@ValenceTv/navigation/useHandOff";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { BooksProps } from "@ValenceTv/screens/Books/Books.types";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const ACROSS = 6;

const RESTS_AFTER_MS = 400;

const HERO = 250;

const ROWS_AT_FIRST = 4;

const ROWS_AT_A_TIME = 4;

const DRAWS_WITHIN_SCREENS = 1.5;

const HEARS_SCROLL_EVERY_MS = 250;

const IN_ORDER = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/**
 * The picture a book lights the page with, where it has one.
 *
 * @param book - The book.
 * @returns Where its cover is served, or nothing.
 */
const moodOf = (book: Book | null): string | null =>
  book?.hasCover === true ? bookCoverUrl(book.id) : null;

/**
 * The books part, for listening: the name of whatever book the remote is on, large, over its
 * cover, then the books somebody is partway through, each saying how far and the chapter they are
 * on, then every series the audiobooks are in, by name, each opening onto its books in order, and
 * beneath them every audiobook there is, by title. A book with nothing to hear is left out, a
 * television being for listening to a book rather than reading one.
 *
 * The page is lit by the cover of whatever the remote rests on, once it has rested there a moment
 * rather than at every step. Every audiobook is drawn a few rows at a time, more as the page nears
 * its end, since drawing a whole library of covers at once held the television up.
 *
 * @param libraryIds - The books libraries.
 * @param onOpen - Told which book was chosen.
 * @param onOpenSeries - Told which series was chosen.
 * @param onFeature - Told which picture lights the page.
 * @param upTo - The tab this page belongs under, which pressing up from the top row goes to.
 */
const BooksPage = ({ libraryIds, onOpen, onOpenSeries, onFeature, upTo }: BooksProps) => {
  const { books, isPending } = useAudiobooks(libraryIds);
  const listening = useQuery(bookQueries.listening());
  const screen = useTheScreen();
  const room = useRoomToFill();
  const upToBar = useHandOff("up", upTo);
  const [featured, setFeatured] = useState<Book | null>(null);
  const [rowsDrawn, setRowsDrawn] = useState(ROWS_AT_FIRST);
  const resting = useRef<ReturnType<typeof setTimeout> | null>(null);

  const partway = useMemo(() => stillListening(listening.data ?? []), [listening.data]);
  const series = useMemo(
    () =>
      seriesIn(books)
        .sort((one, other) => IN_ORDER.compare(one.name, other.name))
        .map((one) => ({ series: one })),
    [books],
  );
  const shown = featured ?? partway[0]?.book ?? books[0] ?? null;

  useEffect(
    () => () => {
      if (resting.current !== null) {
        clearTimeout(resting.current);
      }
    },
    [],
  );

  useEffect(() => {
    onFeature(moodOf(shown));
  }, [shown, onFeature]);

  const restOn = useCallback((book: Book) => {
    if (resting.current !== null) {
      clearTimeout(resting.current);
    }

    resting.current = setTimeout(() => {
      setFeatured(book);
    }, RESTS_AFTER_MS);
  }, []);

  const restOnShelf = useCallback(
    (book: Book) => {
      upToBar.arrive();
      restOn(book);
    },
    [restOn, upToBar],
  );

  const restOnSeries = useCallback(
    (book: Book) => {
      if (partway.length === 0) {
        upToBar.arrive();
      } else {
        upToBar.leave();
      }

      restOn(book);
    },
    [partway.length, restOn, upToBar],
  );

  const drawNearTheEnd = useCallback(
    (seen: number, tall: number, window: number) => {
      if (rowsDrawn * ACROSS < books.length && tall - seen < window * (1 + DRAWS_WITHIN_SCREENS)) {
        setRowsDrawn((drawn) => drawn + ROWS_AT_A_TIME);
      }
    },
    [rowsDrawn, books.length],
  );

  const heardScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;

      drawNearTheEnd(contentOffset.y, contentSize.height, layoutMeasurement.height);
    },
    [drawNearTheEnd],
  );

  const width = Math.floor(
    (screen.width - tokens.space.edge * 2 - tokens.space.lg * (ACROSS - 1)) / ACROSS,
  );

  if (isPending) {
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" color={tokens.colours.text} />
      </View>
    );
  }

  if (books.length === 0) {
    return (
      <View style={styles.waiting}>
        <Text style={styles.empty}>{t("tv.books.thereAreNoAudiobooksHereYet")}</Text>
      </View>
    );
  }

  return (
    <View style={styles.page} onLayout={room.onLayout}>
      <View style={styles.hero}>
        <Text numberOfLines={1} style={styles.name}>
          {shown?.title ?? t("common.books")}
        </Text>
        {shown === null ? null : (
          <Text numberOfLines={1} style={styles.detail}>
            {shown.authors?.join(", ") ?? ""}
          </Text>
        )}
      </View>

      {room.height === null ? null : (
        <ScrollView
          {...roomAtTheEdge("down")}
          style={{ height: room.height - HERO }}
          contentContainerStyle={styles.inside}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={HEARS_SCROLL_EVERY_MS}
          onScroll={heardScroll}
          onContentSizeChange={(_, tall) => {
            drawNearTheEnd(0, tall, (room.height ?? 0) - HERO);
          }}
        >
          {partway.length === 0 ? null : (
            <BookShelf
              title={t("common.continueListening")}
              books={partway}
              onOpen={onOpen}
              onFocus={restOnShelf}
            />
          )}

          {series.length === 0 ? null : (
            <BookShelf
              title={t("common.bookSeries")}
              books={series}
              onOpen={onOpen}
              onOpenSeries={onOpenSeries}
              onFocus={restOnSeries}
            />
          )}

          <View style={styles.every}>
            <Text style={styles.title}>{t("tv.books.everyAudiobook")}</Text>

            <FocusGuide isRemembering={rowsRememberTheirPlace} style={styles.grid}>
              {books.slice(0, rowsDrawn * ACROSS).map((book, at) => (
                <BookTile
                  key={book.id}
                  book={book}
                  width={width}
                  isUrgent={at < ACROSS}
                  onPress={onOpen}
                  onFocus={(on) => {
                    restOn(on);

                    if (partway.length === 0 && series.length === 0 && at < ACROSS) {
                      upToBar.arrive();
                    } else {
                      upToBar.leave();
                    }
                  }}
                />
              ))}
            </FocusGuide>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

const Books = memo(BooksPage);

Books.displayName = "Books";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  empty: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  hero: {
    height: HERO,
    justifyContent: "flex-end",
    paddingHorizontal: tokens.space.edge,
    paddingBottom: tokens.space.lg,
    gap: tokens.space.xs,
  },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.hero,
    ...lineOnAndroid(tokens.type.hero),
    fontWeight: "800",
    maxWidth: 1300,
  },
  detail: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  inside: { paddingBottom: tokens.space.xl, gap: tokens.space.lg },
  every: { gap: tokens.space.xs },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    paddingHorizontal: tokens.space.edge,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.space.lg,
    paddingHorizontal: tokens.space.edge,
    paddingTop: tokens.space.md,
  },
});

export { Books };
