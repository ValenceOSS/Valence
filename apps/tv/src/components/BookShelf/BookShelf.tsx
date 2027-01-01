import { memo } from "react";
import { seriesAuthors } from "@ValenceClient/books/seriesAuthors";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { BookTile } from "@ValenceTv/components/BookTile/BookTile";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { BookShelfProps } from "@ValenceTv/components/BookShelf/BookShelf.types";
import { t } from "@ValenceI18n/t";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const IN_VIEW = 8;

/**
 * A named row of audiobooks, or of series of them, for the remote to move along, which catches the
 * remote across the whole width of the screen as the television's other shelves do. A series wears
 * its first book's cover, with how many books it holds in the corner.
 *
 * @param title - What the row is.
 * @param books - What is on it: books, each with how far through it somebody is where that is
 *   shown, or series.
 * @param onOpen - Told which book was chosen.
 * @param onOpenSeries - Told which series was chosen.
 * @param onFocus - Told which book the remote is on, or the first book of the series it is on.
 */
const BookShelfRow = ({ title, books, onOpen, onOpenSeries, onFocus }: BookShelfProps) => (
  <View style={styles.shelf}>
    <Text style={styles.title}>{title}</Text>

    <FocusGuide isRemembering={rowsRememberTheirPlace}>
      <FlatList
        {...roomAtTheEdge("along")}
        horizontal
        initialNumToRender={IN_VIEW}
        maxToRenderPerBatch={IN_VIEW}
        windowSize={3}
        removeClippedSubviews={false}
        data={books}
        keyExtractor={(item) => ("series" in item ? `series:${item.series.name}` : item.book.id)}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.inside}
        style={styles.row}
        renderItem={({ item }) => {
          if ("series" in item) {
            const { series } = item;
            const [first] = series.books;

            return first === undefined ? null : (
              <BookTile
                book={first}
                name={series.name}
                detail={seriesAuthors(series).join(", ")}
                count={series.books.length}
                countLabel={t("common.count.books", { count: series.books.length })}
                onPress={() => {
                  onOpenSeries?.(series);
                }}
                {...(onFocus === undefined ? {} : { onFocus })}
              />
            );
          }

          return (
            <BookTile
              book={item.book}
              onPress={onOpen}
              {...(item.fraction === undefined ? {} : { fraction: item.fraction })}
              {...(item.detail === undefined ? {} : { detail: item.detail })}
              {...(onFocus === undefined ? {} : { onFocus })}
            />
          );
        }}
      />
    </FocusGuide>
  </View>
);

const BookShelf = memo(BookShelfRow);

BookShelf.displayName = "BookShelf";

const styles = StyleSheet.create({
  shelf: { gap: tokens.space.xs },
  title: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    paddingHorizontal: tokens.space.edge,
  },
  row: { overflow: "visible" },
  inside: {
    paddingHorizontal: tokens.space.edge,
    paddingVertical: tokens.space.md,
    gap: tokens.space.lg,
  },
});

export { BookShelf };
