import { cn } from '@ValenceUI/cn';
import { Icon } from '@ValenceUI/Icon';
import type { IconTileProps } from './IconTile.types';

/**
 * The square an icon sits in at the start of a row that stands for a kind of thing — a library, a
 * role — tinted with the colour that thing is known by, its icon in that colour at full strength.
 * Where it has no colour of its own it is drawn in quiet greys. One shape for all of them, so every
 * list of things in the admin area starts the same way.
 *
 * @param of - The icon.
 * @param colour - The colour it is known by, as any CSS colour, or null for none.
 */
const IconTile = ({ of, colour }: IconTileProps) => (
  <span
    aria-hidden
    className={cn(
      'flex size-9 shrink-0 items-center justify-center rounded-lg',
      colour === null ? 'bg-[var(--surface-active)] text-text-muted' : '',
    )}
    style={
      colour === null
        ? {}
        : { backgroundColor: `color-mix(in oklab, ${colour} 16%, transparent)`, color: colour }
    }
  >
    <Icon of={of} size={18} tone="inherit" />
  </span>
);

IconTile.displayName = 'IconTile';

export { IconTile };
