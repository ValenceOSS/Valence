import { FlatList, StyleSheet, View } from "react-native";
import { HistoryCard } from "@ValenceTv/components/HistoryCard/HistoryCard";
import { HISTORY_CARD_WIDTH } from "@ValenceTv/components/HistoryCard/HISTORY_CARD_WIDTH";
import { ShelfSkeleton } from "@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton";
import { groupHistory } from "@ValenceClient/history/groupHistory";
import { useInfiniteQuery } from "@tanstack/react-query";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { ACCOUNT_LAYOUT } from "@ValenceTv/screens/Account/ACCOUNT_LAYOUT";
import { roomAtTheEdge } from "@ValenceTv/theme/roomAtTheEdge";
import { tokens } from "@ValenceTv/theme/tokens";
import type { YourHistoryProps } from "@ValenceTv/screens/Account/components/YourHistory/YourHistory.types";
import { FocusGuide } from "@ValenceTv/components/FocusGuide/FocusGuide";

const AT_MOST = 10;

/**
 * What this viewer has watched lately, newest first, on their account page, as a shelf of wide
 * cards each opening the film or the programme it was — for finding again something watched last
 * week from the sofa. A programme stands once, at the episode watched last. The whole history opens
 * from the row beneath it.
 * Nothing is drawn where nothing has been watched. The list catches the remote across the whole
 * width of the page.
 *
 * @param onOpen - Told which film or programme a chosen viewing was.
 * @param onFocus - Told when the remote comes onto the list.
 * @param isReady - Whether to build what is on it, or show its shape while the remote is passing.
 */
const YourHistory = ({ onOpen, onFocus, isReady }: YourHistoryProps) => {
  const history = useInfiniteQuery(viewingQueries.history());
  const watched = groupHistory(history.data?.pages.flat() ?? []).slice(0, AT_MOST);

  if (history.isPending || !isReady) {
    return (
      <ShelfSkeleton
        width={HISTORY_CARD_WIDTH}
        height={Math.round((HISTORY_CARD_WIDTH * 9) / 16)}
      />
    );
  }

  if (watched.length === 0) {
    return null;
  }

  return (
    <View style={styles.section}>
      <FocusGuide isRemembering>
        <FlatList
          {...roomAtTheEdge("along")}
          horizontal
          data={watched}
          keyExtractor={(title) => title.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.inside}
          style={styles.row}
          renderItem={({ item }) => (
            <HistoryCard
              watched={item}
              onFocus={onFocus}
              onPress={({ latest }) => {
                onOpen({
                  kind: latest.seriesTitle === null ? "film" : "show",
                  mediaId: latest.mediaItemId,
                  seriesId: latest.seriesId,
                });
              }}
            />
          )}
        />
      </FocusGuide>
    </View>
  );
};

YourHistory.displayName = "YourHistory";

const styles = StyleSheet.create({
  section: { alignSelf: "stretch", marginHorizontal: -ACCOUNT_LAYOUT.room },
  row: { overflow: "hidden" },
  inside: {
    gap: tokens.space.md,
    paddingHorizontal: ACCOUNT_LAYOUT.room,
    paddingVertical: tokens.space.md,
  },
});

export { YourHistory };
