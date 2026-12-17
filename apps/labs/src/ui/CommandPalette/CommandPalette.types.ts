import type { Glyph } from '../Glyph';

type CommandPaletteItem = {
  id: string;
  label: string;
  detail?: string;
  icon?: Glyph;
  shortcut?: string | readonly string[];
};

type CommandPaletteGroup = {
  heading: string;
  items: readonly CommandPaletteItem[];
};

type CommandPaletteProps = {
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: readonly CommandPaletteGroup[];
  onSelect: (id: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  emptyLabel?: string;
  closeKey?: string;
  moveLabel?: string;
  chooseLabel?: string;
};

export type { CommandPaletteGroup, CommandPaletteItem, CommandPaletteProps };
