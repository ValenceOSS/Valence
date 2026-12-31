import type { MediaTileShape } from "@ValenceLabs/core/components/MediaTile/MediaTile.types";

const MEDIA_TILE_SHAPES: Record<MediaTileShape, string> = {
  poster: "aspect-[2/3]",
  wide: "aspect-video",
  square: "aspect-square",
};

export { MEDIA_TILE_SHAPES };
