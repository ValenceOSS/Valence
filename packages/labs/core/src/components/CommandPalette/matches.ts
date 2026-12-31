import type { CommandPaletteItem } from "@ValenceLabs/core/components/CommandPalette/CommandPalette.types";

/** Whether an item's name or detail holds every word typed, in any order and either case. */
const matches = (item: CommandPaletteItem, query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const said = `${item.label} ${item.detail ?? ""}`.toLowerCase();
  return words.every((word) => said.includes(word));
};

export { matches };
