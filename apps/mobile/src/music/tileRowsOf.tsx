import { StyleSheet, View } from 'react-native';
import { DRAWN_LARGER } from '@ValenceMobile/platform/DRAWN_LARGER';
import type { AudioTile } from './AudioTile';
import type { ScreenRows } from '@ValenceMobile/components/Screen/Screen.types';

const ACROSS = 2;

const GAP = 12;

const styles = StyleSheet.create({
  row: { columnGap: GAP, flexDirection: 'row', paddingBottom: 16 },
});

/**
 * Tiles laid two to a row for a page to draw only as they come near the screen: albums, artists,
 * shows, stations and books in a grid that fills the width edge to edge, however many thousands
 * there are.
 *
 * @param tiles - The tiles.
 * @param width - How wide the page's content is.
 * @returns The rows.
 */
const tileRowsOf = (tiles: readonly AudioTile[], width: number): ScreenRows => {
  const side = Math.floor((width - GAP * DRAWN_LARGER * (ACROSS - 1)) / ACROSS);

  return {
    count: Math.ceil(tiles.length / ACROSS),
    keyOf: (at) =>
      tiles
        .slice(at * ACROSS, at * ACROSS + ACROSS)
        .map((tile) => tile.key)
        .join('|'),
    draw: (at) => (
      <View style={styles.row}>
        {tiles.slice(at * ACROSS, at * ACROSS + ACROSS).map((tile) => (
          <View key={tile.key}>{tile.draw(side)}</View>
        ))}
      </View>
    ),
  };
};

export { tileRowsOf };
