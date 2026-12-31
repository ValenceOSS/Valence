import type { ReactNode } from "react";
import type { AudioTile } from "@ValenceMobile/music/AudioTile";

type PartOfAudio = {
  above: ReactNode;
  tiles: readonly AudioTile[];
  below?: ReactNode;
};

export type { PartOfAudio };
