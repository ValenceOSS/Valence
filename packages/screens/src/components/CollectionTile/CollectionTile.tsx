import { Button } from "@ValenceLabs/core/components/Button/Button";
import { CollectionCover } from "@ValenceScreens/components/CollectionCover/CollectionCover";
import type { CollectionTileProps } from "@ValenceScreens/components/CollectionTile/CollectionTile.types";
import { t } from "@ValenceI18n/t";

const LIFTS = [
  "transition-[translate,scale] duration-[var(--duration-fast)] ease-[var(--ease-out)]",
  "hover-hover:group-hover/tile:-translate-y-1 group-active/tile:scale-[0.98]",
  "motion-reduce:transition-none motion-reduce:hover-hover:group-hover/tile:translate-y-0",
].join(" ");

/**
 * A collection on a shelf: its cover standing upright among the posters, its name, and how many
 * films and programmes in it this viewer may see. Pressing it opens the collection.
 *
 * @param collection - The collection.
 * @param onOpen - Told it was chosen.
 */
const CollectionTile = ({ collection, onOpen }: CollectionTileProps) => (
  <div className="group/tile min-w-0">
    <Button
      variant="plain"
      morph={false}
      tooltip={false}
      className="group/press flex h-auto w-full min-w-0 flex-col items-stretch justify-start gap-3 rounded-lg p-0 text-start whitespace-normal focus-visible:[outline:none] [&>.v-btn-text]:contents"
      onClick={onOpen}
    >
      <span
        className={`block rounded-lg shadow-[var(--shadow-artwork)] group-focus-visible/press:[outline:var(--focus-ring)] group-focus-visible/press:outline-offset-[-2px] ${LIFTS}`}
      >
        <CollectionCover collection={collection} className="w-full" />
      </span>

      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[0.9375rem] font-semibold tracking-[-0.01em] text-text">
          {collection.name}
        </span>
        <span className="truncate text-[0.8125rem] text-muted">
          {t("common.count.titles", { count: collection.entryCount })}
        </span>
      </span>
    </Button>
  </div>
);

CollectionTile.displayName = "CollectionTile";

export { CollectionTile };
