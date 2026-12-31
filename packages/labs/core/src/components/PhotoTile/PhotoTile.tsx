import { CircleDot, Layers } from "@keyline-icons/react";
import { Heart, Play } from "@keyline-icons/react/fill";
import { useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { CheckboxMark } from "@ValenceLabs/core/components/CheckboxMark/CheckboxMark";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { PhotoTileProps } from "@ValenceLabs/core/components/PhotoTile/PhotoTile.types";
import { photoTileCheckStyles } from "@ValenceLabs/core/components/PhotoTile/photoTileCheckStyles";
import { photoTileCoverStyles } from "@ValenceLabs/core/components/PhotoTile/photoTileCoverStyles";
import { photoTileStyles } from "@ValenceLabs/core/components/PhotoTile/photoTileStyles";

const HOLD_MS = 450;

/** One photo in a moment: it fades in over a blurred stand-in, opens on a press, and ticks from the checkbox on its corner, by a long press on a touch screen, or by dragging across from another tick, sinking back into an accent ring when ticked. */
const PhotoTile = ({
  photo,
  selected = false,
  selecting = false,
  selectLabel,
  onOpen,
  onToggle,
  onPaintStart,
  onPaintOver,
  className,
}: PhotoTileProps) => {
  const [loaded, setLoaded] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const letGo = () => {
    if (hold.current !== null) clearTimeout(hold.current);
    hold.current = null;
  };
  const marked =
    photo.kind === "video" ||
    photo.kind === "live" ||
    photo.kind === "burst" ||
    photo.favourite === true;
  return (
    <div
      className={cn(photoTileStyles(), className)}
      data-selected={selected || undefined}
      data-selecting={selecting || undefined}
      onPointerEnter={onPaintOver}
    >
      {photo.placeholder === undefined ? null : (
        <span
          aria-hidden="true"
          className="absolute inset-0 [scale:1.1] bg-cover bg-center [filter:blur(10px)]"
          style={{ backgroundImage: `url(${photo.placeholder})` }}
        />
      )}
      <img
        ref={(img) => {
          if (img?.complete === true && img.naturalWidth > 0) setLoaded(true);
        }}
        className="relative block size-full object-cover opacity-0 [transition:opacity_0.3s_ease] data-loaded:opacity-100"
        src={photo.src}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        data-loaded={loaded || undefined}
        onLoad={() => setLoaded(true)}
      />
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={photo.alt}
        className={photoTileCoverStyles()}
        onPointerDown={(event) => {
          held.current = false;
          if (event.pointerType !== "touch" || onToggle === undefined) return;
          hold.current = setTimeout(() => {
            held.current = true;
            onToggle(false);
          }, HOLD_MS);
        }}
        onPointerUp={letGo}
        onPointerLeave={letGo}
        onPointerCancel={letGo}
        onContextMenu={(event) => {
          if (held.current) event.preventDefault();
        }}
        onClick={(event) => {
          if (held.current) {
            held.current = false;
            return;
          }
          if (selecting) onToggle?.(event.shiftKey);
          else onOpen?.();
        }}
      />
      {onToggle === undefined ? null : (
        <Button
          variant="plain"
          morph={false}
          tooltip={false}
          pressed={selected}
          aria-label={selectLabel ?? `Select ${photo.alt}`}
          className={photoTileCheckStyles()}
          onPointerDown={(event) => {
            if (event.pointerType === "mouse" && event.button === 0) onPaintStart?.();
          }}
          onClick={(event) => onToggle(event.shiftKey)}
        >
          <CheckboxMark checked={selected} size="sm" />
        </Button>
      )}
      {marked ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute start-1.5 bottom-1.5 z-2 flex h-6 items-center gap-1.5 rounded-[calc(20px*var(--round))] bg-(--glass-fill) px-2 text-[11.5px] font-semibold text-(--photo-ink) tabular-nums [backdrop-filter:blur(14px)_saturate(1.6)] [&_svg]:size-3.5"
        >
          {photo.favourite === true ? <Heart /> : null}
          {photo.kind === "live" ? <CircleDot /> : null}
          {photo.kind === "burst" ? <Layers /> : null}
          {photo.kind === "video" ? (
            <>
              <Play className="size-3!" />
              {photo.duration}
            </>
          ) : null}
        </span>
      ) : null}
    </div>
  );
};
PhotoTile.displayName = "PhotoTile";

export { PhotoTile };
