import { StyleSheet, View } from "react-native";
import { DRAWN_LARGER } from "@ValenceMobile/platform/DRAWN_LARGER";
import { howWideACell } from "@ValenceMobile/components/APosterGrid/howWideACell";
import type { AudioTile } from "@ValenceMobile/music/AudioTile";
import type { ScreenRows } from "@ValenceMobile/components/Screen/Screen.types";

const AT_LEAST_ACROSS = 2;

const TILE_AT_MOST = 180;

const GAP = 12;

const styles = StyleSheet.create({
  row: { columnGap: GAP, flexDirection: "row", paddingBottom: 16 },
});

/**
 * Tiles laid as many to a row as fit, two at the least, for a page to draw only as they come near
 * the screen: albums, artists, shows, stations and books in a grid that fills the width edge to
 * edge, however many thousands there are, two across a phone and more across a tablet.
 *
 * @param tiles - The tiles.
 * @param width - How wide the page's content is.
 * @returns The rows.
 */
const tileRowsOf = (tiles: readonly AudioTile[], width: number): ScreenRows => {
  const gap = GAP * DRAWN_LARGER;
  const across = Math.max(AT_LEAST_ACROSS, Math.floor((width + gap) / (TILE_AT_MOST + gap)));
  const side = Math.floor(howWideACell(width, across, gap));

  return {
    count: Math.ceil(tiles.length / across),
    keyOf: (at) =>
      tiles
        .slice(at * across, at * across + across)
        .map((tile) => tile.key)
        .join("|"),
    draw: (at) => (
      <View style={styles.row}>
        {tiles.slice(at * across, at * across + across).map((tile) => (
          <View key={tile.key}>{tile.draw(side)}</View>
        ))}
      </View>
    ),
  };
};

export { tileRowsOf };
