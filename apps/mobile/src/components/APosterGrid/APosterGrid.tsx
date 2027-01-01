import { useCallback, useMemo, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GRID_GAP } from "@ValenceMobile/components/APosterGrid/GRID_GAP";
import { SCREEN_EDGE_DRAWN } from "@ValenceMobile/components/Screen/SCREEN_EDGE_DRAWN";
import { UNDER_THE_STATUS_BAR } from "@ValenceMobile/components/Screen/UNDER_THE_STATUS_BAR";
import { useGridCells } from "@ValenceMobile/hooks/useGridCells";
import { AnArrival } from "@ValenceMobile/components/AnArrival/AnArrival";
import { ACardArrival } from "@ValenceMobile/components/ACardArrival/ACardArrival";
import { BackArrow } from "@ValenceMobile/components/BackArrow/BackArrow";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import type { ListRenderItemInfo, NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import type { APosterGridProps } from "@ValenceMobile/components/APosterGrid/APosterGrid.types";

const SCROLLED = 4;

const CLEAR_OF_THE_ARROW = 56;

const styles = StyleSheet.create({
  footer: { paddingTop: 20 },
  header: { gap: 20 },
  row: { gap: GRID_GAP },
  whole: { flex: 1 },
});

const FIRST_SCREENFUL = 12;

const ROWS_A_BATCH = 3;

const SCREENFULS_KEPT = 5;

/**
 * A screen that is a grid of posters, under whatever heads it, drawing only the rows in view.
 *
 * A library of thousands is drawn as quickly as one of ten, because the rows scrolled past are let
 * go and the rows not yet reached are not drawn. A poster arrives the first time it is drawn and is
 * simply there when it is scrolled back to. It fits as many posters across as the phone is
 * wide, and lays the header out as a screen would, so it sits among the other screens unnoticed.
 *
 * @param header - What sits above the posters and scrolls away with them.
 * @param items - What there is a poster for.
 * @param keyOf - What tells one from another.
 * @param drawn - Draws one.
 * @param across - How many to a row, where it is not as many posters as fit; each is then told how
 *   wide its column is, so a grid of albums fills the screen rather than leaving a gap at its edge.
 * @param onScrolled - Told whether it has been scrolled from its top.
 * @param onScrolledTo - Told how far down it has been scrolled, as it scrolls.
 * @param onNearTheEnd - Told the end is coming into view, to fetch what follows.
 * @param footer - What goes after the last row, such as a sign that more is on its way.
 * @param onBack - Told somebody is done with it, for a grid that is a page of its own rather than a
 *   part of the library, which then has the way back and the page's own ground behind it.
 */
const APosterGrid = <Item,>({
  header,
  items,
  keyOf,
  drawn,
  across: asked,
  onScrolled,
  onScrolledTo,
  onNearTheEnd,
  footer,
  onBack,
}: APosterGridProps<Item>) => {
  const room = useSafeAreaInsets();
  const colours = useTheColours();
  const { across, cell } = useGridCells(asked);
  const wasScrolled = useRef<boolean | null>(null);

  const arrived = useRef(new Set<string>());

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Item>) => {
      const key = keyOf(item);

      return (
        <AnArrival>
          <ACardArrival
            at={index < FIRST_SCREENFUL ? index : index % across}
            isArrived={arrived.current.has(key)}
            onArrived={() => {
              arrived.current.add(key);
            }}
          >
            {drawn(item, cell)}
          </ACardArrival>
        </AnArrival>
      );
    },
    [drawn, cell, keyOf, across],
  );

  const footing = useMemo(
    () => (footer === undefined ? undefined : <View style={styles.footer}>{footer}</View>),
    [footer],
  );

  const head = useMemo(() => <View style={styles.header}>{header}</View>, [header]);

  const spacing = useMemo(
    () => ({
      gap: GRID_GAP * DRAWN_LARGER,
      paddingBottom: room.bottom + SCREEN_EDGE_DRAWN,
      paddingHorizontal: SCREEN_EDGE_DRAWN,
      paddingTop: room.top + (onBack === undefined ? UNDER_THE_STATUS_BAR : CLEAR_OF_THE_ARROW),
    }),
    [room.bottom, room.top, onBack],
  );

  const onScroll = useCallback(
    ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const isScrolled = nativeEvent.contentOffset.y > SCROLLED;

      onScrolledTo?.(nativeEvent.contentOffset.y);

      if (isScrolled !== wasScrolled.current) {
        wasScrolled.current = isScrolled;
        onScrolled?.(isScrolled);
      }
    },
    [onScrolled, onScrolledTo],
  );

  const grid = (
    <FlatList
      key={across}
      data={items}
      numColumns={across}
      keyExtractor={keyOf}
      renderItem={renderItem}
      initialNumToRender={Math.ceil(FIRST_SCREENFUL / across)}
      maxToRenderPerBatch={ROWS_A_BATCH}
      windowSize={SCREENFULS_KEPT}
      removeClippedSubviews
      ListHeaderComponent={head}
      {...(across > 1 ? { columnWrapperStyle: styles.row } : {})}
      contentContainerStyle={spacing}
      style={styles.whole}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={onScroll}
      {...(onNearTheEnd === undefined
        ? {}
        : { onEndReached: onNearTheEnd, onEndReachedThreshold: 1.5 })}
      {...(footing === undefined ? {} : { ListFooterComponent: footing })}
    />
  );

  if (onBack === undefined) {
    return grid;
  }

  return (
    <View style={[styles.whole, { backgroundColor: colours.surface }]}>
      {grid}
      <BackArrow onBack={onBack} />
    </View>
  );
};

APosterGrid.displayName = "APosterGrid";

export { APosterGrid };
