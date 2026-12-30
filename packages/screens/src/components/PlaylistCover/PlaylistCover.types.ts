import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type PlaylistCoverProps = {
  name: string;
  albumIds: readonly string[];
  artwork?: string | null;
  standIn?: Glyph;
  iconSize?: number;
  className?: string;
};

export type { PlaylistCoverProps };
