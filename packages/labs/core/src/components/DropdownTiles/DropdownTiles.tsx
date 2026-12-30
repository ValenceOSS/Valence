import { Menu } from '@base-ui/react/menu';
import { Children, type ReactNode } from 'react';
import { cn } from '@ValenceLabs/core/functions/cn';

const COLUMNS = ['auto-cols-[100%]', 'auto-cols-[50%]', 'auto-cols-[calc(100%/3)]'];

/**
 * A row of tiles across the top of a menu, a face over a name, edge to edge on a band of fine
 * dots. Four are in view at most; beyond that the row scrolls sideways a tile at a time.
 *
 * @param label - What the tiles are, read out to anybody who cannot see them.
 * @param children - The tiles.
 */
const DropdownTiles = ({ label, children }: { label: string; children: ReactNode }) => (
  <Menu.Group
    aria-label={label}
    className="relative isolate -mx-[5px] -mt-[5px] mb-2 bg-wash not-first:mt-1"
  >
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 [background-image:radial-gradient(circle,var(--color-line)_0.8px,transparent_1.3px)] [background-size:6px_6px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
    />
    <div
      className={cn(
        'dd-tiles grid min-w-[17.5rem] snap-x snap-mandatory grid-flow-col overflow-x-auto pt-2 pb-1.5 [scrollbar-width:none]',
        COLUMNS[Children.count(children) - 1] ?? 'auto-cols-[25%]',
      )}
    >
      {children}
    </div>
  </Menu.Group>
);
DropdownTiles.displayName = 'DropdownTiles';

export { DropdownTiles };
