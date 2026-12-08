import { FormattedNumber } from '@ValenceUI/FormattedNumber';
import { Rail } from '@ValenceUI/Rail';
import { RevealItem } from '@ValenceUI/RevealItem';
import { VirtualGrid } from '@ValenceUI/VirtualGrid';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';
import type { MusicShelfProps, ShelfReach } from './MusicShelf.types';
import { say } from '@ValenceI18n/say';

const TILE_WIDTHS: Record<MediaGridSize, number> = { small: 136, medium: 168, large: 224 };

const BENEATH_THE_TILE = 62;

const GAP = 24;

/**
 * What a shelf's tag says about where its music comes from.
 *
 * @param reach - Whether it is all in the library, or reaches beyond it.
 * @returns The tag.
 */
const tagOf = (reach: ShelfReach): string =>
  reach === 'library'
    ? say('screens.musicShelf.fromYourLibrary')
    : say('screens.musicShelf.beyondYourLibrary');

/**
 * A run of albums, artists or playlists under a heading, either as a rail that pages sideways —
 * the same rail the film pages use — or as a grid that wraps, for a page that is only that list.
 *
 * In a rail each tile is revealed a moment after the one before it, so a shelf assembles rather
 * than appears. The grid draws only the rows in view, since a page of every album in a large
 * library would otherwise hold thousands of tiles and their artwork at once; its first screenful
 * arrives one after another and a tile scrolled away and back simply appears.
 *
 * @param heading - What the shelf holds.
 * @param layout - A rail to page through, or a grid to scroll down.
 * @param size - How big a rail's tiles are: large, the same on every row of the music section,
 *   unless a row asks for the smaller ones.
 * @param count - How many there are, where that is worth saying.
 * @param about - One line saying what the shelf holds and why it is there.
 * @param reach - Whether everything on it is in the library or some of it is not, said in a tag
 *   beside the heading.
 * @param gridSize - How big a grid's tiles are.
 * @param action - Anything to do with the whole shelf, beside its heading.
 * @param tiles - The tiles, each under the key it is known by.
 */
const MusicShelf = ({
  heading,
  layout = 'rail',
  size = 'large',
  count,
  about,
  reach,
  gridSize = 'medium',
  action,
  tiles,
}: MusicShelfProps) => {
  if (layout === 'rail') {
    return (
      <Rail
        title={heading}
        sizesCards
        cards={size === 'large' ? 'large' : 'portrait'}
        className="[--rail-lane:var(--music-lane)] sm:[--rail-lane:var(--music-lane)]"
        {...(count === undefined ? {} : { count })}
        about={about}
        tag={reach === undefined ? undefined : tagOf(reach)}
        {...(action === undefined ? {} : { action })}
      >
        {tiles.map(({ key, tile }, at) => (
          <RevealItem key={key} index={at}>
            {tile}
          </RevealItem>
        ))}
      </Rail>
    );
  }

  return (
    <section aria-label={heading} className="flex flex-col gap-4 px-[var(--music-lane)]">
      <header className="flex items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-baseline gap-2 text-lg font-semibold tracking-tight text-text">
              {heading}
              {count === undefined ? null : (
                <FormattedNumber value={count} className="text-sm font-normal text-text-muted/70" />
              )}
            </h2>
            {reach === undefined ? null : (
              <span className="rounded-full border border-border px-2 py-0.5 text-xs font-medium text-text-muted">
                {tagOf(reach)}
              </span>
            )}
          </div>
          {about === undefined ? null : <p className="text-sm text-text-muted">{about}</p>}
        </div>
        {action}
      </header>

      <VirtualGrid
        count={tiles.length}
        leastCardWidth={TILE_WIDTHS[gridSize]}
        rowHeight={TILE_WIDTHS[gridSize] + BENEATH_THE_TILE}
        gap={GAP}
        label={heading}
      >
        {(at) => {
          const one = tiles[at];

          return one === undefined ? null : <div key={one.key}>{one.tile}</div>;
        }}
      </VirtualGrid>
    </section>
  );
};

MusicShelf.displayName = 'MusicShelf';

export { MusicShelf };
