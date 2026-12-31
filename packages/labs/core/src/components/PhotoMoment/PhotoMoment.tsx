import { useId } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { PhotoTile } from "@ValenceLabs/core/components/PhotoTile/PhotoTile";
import type { PhotoMomentProps } from "@ValenceLabs/core/components/PhotoMoment/PhotoMoment.types";
import { photoMomentMoreStyles } from "@ValenceLabs/core/components/PhotoMoment/photoMomentMoreStyles";
import { shownOf } from "@ValenceLabs/core/components/PhotoMoment/shownOf";

const EMPTY: ReadonlySet<string> = new Set();

/** One outing in a library, on a card of its own: where and when above, its lead photo large among the rest, and the last tile counting what's left until the moment is opened out. */
const PhotoMoment = ({
  group,
  columns,
  expanded = false,
  onExpand,
  selected = EMPTY,
  selecting = false,
  onToggle,
  onToggleAll,
  onOpen,
  onPaintStart,
  onPaintOver,
}: PhotoMomentProps) => {
  const heading = useId();
  const ids = group.photos.map((photo) => photo.id);
  const all = ids.length > 0 && ids.every((id) => selected.has(id));
  const { lead, shown, hidden } = shownOf(group.photos.length, columns, expanded);
  const count = `${group.photos.length} ${group.photos.length === 1 ? "photo" : "photos"}`;
  return (
    <section
      aria-labelledby={heading}
      className="rounded-[calc(44px*var(--round))] bg-(--color-raised) p-2 [box-shadow:var(--card-raised-shadow)]"
    >
      <header className="flex min-h-12 items-center gap-2 ps-2.5 pe-1 pt-0.5 pb-2">
        <div className="min-w-0 flex-1">
          <h3 id={heading} className="m-0 truncate text-[16px] leading-5 font-semibold">
            {group.place ?? group.title}
          </h3>
          <p className="m-0 truncate text-[13px] leading-[18px] text-muted">
            {group.place === undefined ? count : `${group.title} · ${count}`}
          </p>
        </div>
        {expanded &&
        onExpand !== undefined &&
        shownOf(group.photos.length, columns, false).hidden > 0 ? (
          <Button variant="ghost" size="sm" onClick={() => onExpand(false)}>
            Show less
          </Button>
        ) : null}
        {onToggleAll === undefined ? null : (
          <Button
            variant={all ? "secondary" : "ghost"}
            size="sm"
            pressed={all}
            aria-label={`${all ? "Deselect" : "Select"} every photo from ${group.place ?? group.title}`}
            onClick={() => onToggleAll(ids, !all)}
          >
            {all ? "Selected" : "Select"}
          </Button>
        )}
      </header>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {group.photos.slice(0, shown).map((photo, n) => (
          <div
            key={photo.id}
            className={
              lead && n === 0
                ? "relative col-span-2 row-span-2 aspect-square [--tile-r:40px]"
                : "relative aspect-square"
            }
          >
            <PhotoTile
              photo={photo}
              selected={selected.has(photo.id)}
              selecting={selecting}
              onOpen={() => onOpen?.(photo)}
              onToggle={onToggle === undefined ? undefined : (range) => onToggle(photo.id, range)}
              onPaintStart={() => onPaintStart?.(photo.id)}
              onPaintOver={() => onPaintOver?.(photo.id)}
            />
            {hidden > 0 && n === shown - 1 ? (
              <Button
                variant="plain"
                morph={false}
                tooltip={false}
                aria-label={`Show ${hidden} more from ${group.place ?? group.title}`}
                className={photoMomentMoreStyles()}
                onClick={() => onExpand?.(true)}
              >
                +{hidden}
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </section>
  );
};
PhotoMoment.displayName = "PhotoMoment";

export { PhotoMoment };
