import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

type AMusicTileProps = {
  title: string;
  detail?: string | null;
  artwork: string | null;
  albumIds?: readonly string[];
  isRound?: boolean;
  isTall?: boolean;
  side?: number;
  standIn?: AGlyph;
  corner?: { word: string; label: string } | null;
  onPress: () => void;
  onLongPress?: () => void;
};

export type { AMusicTileProps };
