import type { HeldFile } from '@ValenceContracts/schemas/HeldFile';

type KeptTileProps = {
  file: HeldFile;
  watchedFraction: number | null;
  onWatch: () => void;
  onPause: (isPaused: boolean) => void;
  onDelete: () => void;
};

export type { KeptTileProps };
