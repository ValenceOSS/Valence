import { useMemo } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { seriesIn } from "@ValenceClient/books/seriesIn";
import { seriesKeyOf } from "@ValenceClient/books/seriesKeyOf";
import { useAudiobooks } from "@ValenceTv/books/useAudiobooks";
import { BookTile } from "@ValenceTv/components/BookTile/BookTile";
import { FadeIn } from "@ValenceTv/components/FadeIn/FadeIn";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { useRoomToFill } from "@ValenceTv/layout/useRoomToFill";
import { joinFacts } from "@ValenceTv/library/joinFacts";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { BookSeriesPageProps } from "@ValenceTv/screens/BookSeriesPage/BookSeriesPage.types";
import { t } from "@ValenceI18n/t";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const ACROSS = 6;

/**
 * A series of audiobooks, opened from its place on the books page: its name, large, who wrote it
 * and how many of its books there are to hear, and beneath them every one of them in the order they
 * are heard, each wearing its place in the series and opening as any book does. Where the series is
 * no longer in any books library, it says it could not be found.
 *
 * @param libraryIds - The books libraries.
 * @param name - The series.
 * @param onOpen - Told which book was chosen.
 */
const BookSeriesPage = ({ libraryIds, name, onOpen }: BookSeriesPageProps) => {
  const { books, isPending } = useAudiobooks(libraryIds);
  const screen = useTheScreen();
  const room = useRoomToFill();
  const series = useMemo(
    () => seriesIn(books).find((one) => seriesKeyOf(one.name) === seriesKeyOf(name)) ?? null,
    [books, name],
  );
  const width = Math.floor(
    (screen.width - tokens.space.edge * 2 - tokens.space.lg * (ACROSS - 1)) / ACROSS,
  );

  if (series === null) {
    return (
      <View style={styles.waiting}>
        {isPending ? (
          <ActivityIndicator size="large" color={tokens.colours.text} />
        ) : (
          <Text style={styles.problem}>{t("tv.bookSeriesPage.thisSeriesCouldNotBeFound")}</Text>
        )}
      </View>
    );
  }

  return (
    <FadeIn>
      <View style={styles.page} onLayout={room.onLayout}>
        {room.height === null ? null : (
          <ScrollView
            {...roomAtTheEdge("down")}
            style={{ height: room.height }}
            contentContainerStyle={styles.inside}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.hero}>
              <Text numberOfLines={2} style={styles.name}>
                {series.name}
              </Text>
              <Text numberOfLines={1} style={styles.detail}>
                {joinFacts([
                  seriesAuthors(series).join(", "),
                  t("common.count.books", { count: series.books.length }),
                ])}
              </Text>
            </View>

            <FocusGuide style={styles.grid}>
              {series.books.map((book, at) => (
                <BookTile
                  key={book.id}
                  book={book}
                  width={width}
                  isUrgent={at < ACROSS}
                  hasPreferredFocus={at === 0}
                  onPress={onOpen}
                />
              ))}
            </FocusGuide>
          </ScrollView>
        )}
      </View>
    </FadeIn>
  );
};

BookSeriesPage.displayName = "BookSeriesPage";

const styles = StyleSheet.create({
  page: { flex: 1 },
  waiting: { flex: 1, alignItems: "center", justifyContent: "center" },
  problem: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
  },
  inside: { paddingTop: tokens.space.xl, paddingBottom: tokens.space.xl, gap: tokens.space.md },
  hero: { paddingHorizontal: tokens.space.edge, gap: tokens.space.xs },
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
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.space.lg,
    paddingHorizontal: tokens.space.edge,
    paddingTop: tokens.space.md,
  },
});

export { BookSeriesPage };
