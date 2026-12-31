import { ICON_GROUPS } from "@ValenceLabs/core/components/IconPicker/ICON_GROUPS";
import { iconByName } from "@ValenceLabs/core/components/IconPicker/iconByName";
import type { Glyph } from "@ValenceLabs/core/components/Glyph/Glyph";

type IconGroup = { name: string; icons: readonly (readonly [string, Glyph])[] };

let pending: Promise<readonly IconGroup[]> | null = null;

const wordsOf = (name: string) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .toLowerCase();

/** Loads every Keyline icon once, the hand-picked groups first and the rest after them in one group, each icon added to iconByName under its name in words. */
const loadIcons = (): Promise<readonly IconGroup[]> => {
  pending ??= import("@keyline-icons/react").then((all) => {
    const seen = new Set<Glyph>(ICON_GROUPS.flatMap((g) => g.icons.map(([, icon]) => icon)));
    const rest: (readonly [string, Glyph])[] = [];
    for (const [key, icon] of Object.entries(all)) {
      if (typeof icon !== "function" || seen.has(icon) || key.endsWith("Icon")) continue;
      seen.add(icon);
      const name = wordsOf(key);
      if (iconByName.has(name)) continue;
      iconByName.set(name, icon);
      rest.push([name, icon]);
    }
    return [...ICON_GROUPS, { name: "All icons", icons: rest }];
  });
  return pending;
};

export { loadIcons };
