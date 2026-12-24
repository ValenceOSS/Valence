import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';

type MusicMenuChoice = {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (id: string) => void;
};

type MusicMenuButtonProps = {
  label: string;
  icon: Glyph;
  shows: string;
  choices: readonly MusicMenuChoice[];
};

export type { MusicMenuButtonProps, MusicMenuChoice };
