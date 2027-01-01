import { memo } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useTheScreen } from "@ValenceTv/platform/useTheScreen";
import { watchedFraction } from "@ValenceContracts/schemas/WatchProgress";
import { MediaCard } from "@ValenceTv/components/MediaCard/MediaCard";
import { RoundCard } from "@ValenceTv/components/RoundCard/RoundCard";
import { ROUND_CARD_SIZE } from "@ValenceTv/components/RoundCard/ROUND_CARD_SIZE";
import { cardSizes } from "@ValenceTv/components/MediaCard/cardSizes";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import type { ShelfProps } from "@ValenceTv/components/Shelf/Shelf.types";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";
import { FocusedOnTop } from "@ValenceTv/components/FocusedOnTop/FocusedOnTop";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";
import { rowsRememberTheirPlace } from "@ValenceTv/focus/rowsRememberTheirPlace";

const LARGER = 1.3;

/**
 * Whether a shelf would be drawn the same: the same titles in the same order, and everything else it
 * is handed unchanged. The titles are compared one by one because the front page puts each row
 * together again whenever it is drawn, so an unchanged row still arrives as a new list.
 *
 * @param was - What the shelf was handed last time.
 * @param now - What it is handed now.
 * @returns Whether drawing it again can be skipped.
 */
const isSameShelf = (was: ShelfProps, now: ShelfProps): boolean =>
  was.title === now.title &&
  was.progress === now.progress &&
  was.onOpen === now.onOpen &&
  was.onHold === now.onHold &&
  was.onFocus === now.onFocus &&
  was.upTo === now.upTo &&
  was.shape === now.shape &&
  was.isLarge === now.isLarge &&
  was.isRound === now.isRound &&
  was.areEpisodes === now.areEpisodes &&
  was.areProgrammes === now.areProgrammes &&
  was.isUrgent === now.isUrgent &&
  was.items.length === now.items.length &&
  was.items.every((media, at) => media === now.items[at] || media.id === now.items[at]?.id);

/**
 * A named row of titles for the remote to move along, the television's rail.
 *
 * Each card carries how far through it this viewer is, so a shelf of things somebody started says
 * so at a glance. The row catches the remote across the whole width of the screen, so moving up or
 * down onto a shelf with only a few titles at its left lands on it from anywhere, not only from what
 * sits straight above or below. On a television it sends the remote back to the card it was last on,
 * as the television's own rows do; in a browser, where the row does not bring that card back into
 * line, up and down land on the nearest card instead.
 *
 * The card the remote is on is drawn above the cards beside it, so as it lifts and grows it covers
 * them rather than slipping under the next one along.
 *
 * It is drawn again only when its titles or what it is handed change, so moving about the rest of
 * the page does not draw every card on it again. It builds only the cards that fit across the screen
 * and one more, and keeps a screen's worth either side of the remote, so a long shelf costs no more
 * than a short one.
 *
 * @param title - What the row is.
 * @param items - What is on it.
 * @param progress - How far through each thing this viewer is.
 * @param onOpen - Told which title was chosen.
 * @param onHold - Told which title select was held on.
 * @param shape - Wide cards or posters.
 * @param isLarge - Whether its cards are drawn larger than a shelf's own.
 * @param isRound - Whether its titles are drawn as large round pictures, as a kids’ front page
 *   draws the programmes a child watches most.
 * @param areEpisodes - Whether the cards stand for episodes rather than their programmes.
 * @param areProgrammes - Whether an episode's card is drawn with its programme's own picture, as a
 *   kids’ front page draws what it is carrying on with.
 * @param isUrgent - Whether its pictures are fetched ahead of the others', as the first shelf's are.
 * @param onFocus - Told which title the remote is on.
 * @param upTo - Where pressing up from any card goes, such as the front page's Play button above the
 *   first shelf, where it should not be left to the television.
 */
const ShelfRow = ({
  title,
  items,
  progress,
  onOpen,
  onHold,
  shape = "wide",
  isLarge = false,
  isRound = false,
  areEpisodes = false,
  areProgrammes = false,
  isUrgent = false,
  onFocus,
  upTo,
}: ShelfProps) => {
  const screen = useTheScreen();
  const natural = cardSizes[shape];
  const card = isRound
    ? { width: ROUND_CARD_SIZE, height: ROUND_CARD_SIZE }
    : isLarge
      ? { width: Math.round(natural.width * LARGER), height: Math.round(natural.height * LARGER) }
      : natural;
  const inView = Math.ceil(screen.width / (card.width + tokens.space.md)) + 1;

  return (
    <View style={styles.shelf}>
      <Text style={styles.title}>{title}</Text>

      <FocusGuide isRemembering={rowsRememberTheirPlace}>
        <FlatList
          horizontal
          {...roomAtTheEdge("along")}
          initialNumToRender={inView}
          maxToRenderPerBatch={inView}
          windowSize={3}
          removeClippedSubviews={false}
          CellRendererComponent={FocusedOnTop}
          data={items}
          keyExtractor={(media) => media.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.inside}
          style={styles.row}
          renderItem={({ item }) => {
            const watched = progress.get(item.id);

            if (isRound) {
              return (
                <RoundCard
                  media={item}
                  isUrgent={isUrgent}
                  onPress={onOpen}
                  {...(onFocus === undefined ? {} : { onFocus })}
                  {...(upTo === undefined ? {} : { upTo })}
                />
              );
            }

            return (
              <MediaCard
                media={item}
                shape={shape}
                {...(isLarge ? { width: card.width } : {})}
                isEpisode={areEpisodes}
                isOfProgramme={areProgrammes}
                isUrgent={isUrgent}
                onPress={onOpen}
                {...(onHold === undefined ? {} : { onHold })}
                {...(watched === undefined ? {} : { watchedFraction: watchedFraction(watched) })}
                {...(onFocus === undefined ? {} : { onFocus })}
                {...(upTo === undefined ? {} : { upTo })}
              />
            );
          }}
        />
      </FocusGuide>
    </View>
  );
};

const Shelf = memo(ShelfRow, isSameShelf);

Shelf.displayName = "Shelf";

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
  row: { overflow: "visible", marginTop: -tokens.space.xs },
  inside: {
    paddingHorizontal: tokens.space.edge,
    paddingVertical: tokens.space.md,
    gap: tokens.space.md,
  },
});

export { Shelf };
