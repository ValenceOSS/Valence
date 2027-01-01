import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";

type CommandPaletteItem = {
  id: string;
  label: string;
  detail?: string | undefined;
  icon?: Glyph | undefined;
  shortcut?: string | readonly string[] | undefined;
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
  query?: string | undefined;
  onQueryChange?: ((query: string) => void) | undefined;
  placeholder?: string | undefined;
  emptyLabel?: string | undefined;
  closeKey?: string | undefined;
  closeLabel?: string | undefined;
  instant?: boolean;
  moveLabel?: string | undefined;
  chooseLabel?: string | undefined;
};

export type { CommandPaletteGroup, CommandPaletteItem, CommandPaletteProps };
