import { cn } from "@ValenceLabs/core/functions/cn";
import { BrandGlyph } from "@ValenceLabs/core/components/BrandGlyph/BrandGlyph";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { IconTileProps } from "@ValenceScreens/components/IconTile/IconTile.types";

/**
 * The square an icon sits in at the start of a row that stands for a kind of thing — a library, a
 * role, a download client — tinted with the colour that thing is known by, its icon in that colour
 * at full strength. A thing with a mark of its own, such as a download client, shows that mark in
 * place of an icon. Where it has no colour of its own it is drawn in quiet greys. One shape for all
 * of them, so every list of things in the admin area starts the same way.
 *
 * @param of - The icon, or the name of the mark.
 * @param colour - The colour it is known by, as any CSS colour, or null for none.
 */
const IconTile = ({ of, colour }: IconTileProps) => (
  <span
    aria-hidden
    className={cn(
      "flex size-9 shrink-0 items-center justify-center rounded-lg",
      colour === null ? "bg-wash-hover text-muted" : "",
    )}
    style={
      colour === null
        ? {}
        : { backgroundColor: `color-mix(in oklab, ${colour} 16%, transparent)`, color: colour }
    }
  >
    {typeof of === "string" ? (
      <BrandGlyph of={of} size={18} />
    ) : (
      <Icon of={of} size={18} tone="inherit" />
    )}
  </span>
);

IconTile.displayName = "IconTile";

export { IconTile };
