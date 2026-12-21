import { Check, CircleDot, Layers } from '@keyline-icons/react';
import { Heart, Play } from '@keyline-icons/react/fill';
import { useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { PhotoTileProps } from './PhotoTile.types';
import { photoTileCheckStyles } from './photoTileCheckStyles';
import { photoTileCoverStyles } from './photoTileCoverStyles';
import { photoTileStyles } from './photoTileStyles';

const HOLD_MS = 450;

const MARK =
  'flex items-center gap-1 text-(--photo-ink) [filter:drop-shadow(0_1px_2px_var(--photo-mark-shadow))] [&_svg]:size-4';

/** One photo in a grid: it fades in over a blurred stand-in, opens on a press, and can be ticked from its corner, by a long press on a touch screen, or by dragging across from another tick; a ticked photo draws back from the edges. */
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
  const marked = photo.kind === 'video' || photo.favourite === true;
  return (
    <div
      className={cn(photoTileStyles(), className)}
      data-selected={selected || undefined}
      data-selecting={selecting || undefined}
      onPointerEnter={onPaintOver}
    >
      <div className="absolute inset-0 overflow-hidden [transition:scale_0.2s_var(--ease-out),border-radius_0.2s_var(--ease-out)] group-data-selected/tile:[scale:0.86] group-data-selected/tile:rounded-[calc(20px*var(--round))] motion-reduce:[transition:none]">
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
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-1 h-14 bg-[linear-gradient(to_bottom,var(--photo-scrim),transparent)] opacity-0 [transition:opacity_0.15s_ease] group-hover/tile:opacity-100 group-data-selecting/tile:opacity-100 group-data-selected/tile:hidden"
      />
      {marked ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-1 h-12 bg-[linear-gradient(to_top,var(--photo-scrim),transparent)] group-data-selected/tile:hidden"
        />
      ) : null}
      <Button
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={photo.alt}
        className={photoTileCoverStyles()}
        onPointerDown={(event) => {
          held.current = false;
          if (event.pointerType !== 'touch' || onToggle === undefined) return;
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
            if (event.pointerType === 'mouse' && event.button === 0) onPaintStart?.();
          }}
          onClick={(event) => onToggle(event.shiftKey)}
        >
          <span
            aria-hidden="true"
            className="grid size-5.5 place-items-center rounded-[999px] [corner-shape:round] text-(--photo-ink) [box-shadow:inset_0_0_0_2px_var(--color-white)] bg-(--photo-check) [transition:background-color_0.15s_ease,box-shadow_0.15s_ease] group-data-selected/tile:bg-accent group-data-selected/tile:[box-shadow:inset_0_0_0_2px_var(--color-white)] [&_svg]:size-3.5 [&_svg]:opacity-0 group-data-selected/tile:[&_svg]:opacity-100"
          >
            <Check />
          </span>
        </Button>
      )}
      {photo.kind === 'live' || photo.kind === 'burst' ? (
        <span
          aria-hidden="true"
          className={cn(MARK, 'absolute end-2 top-2 z-2 group-data-selected/tile:opacity-0')}
        >
          {photo.kind === 'live' ? <CircleDot /> : <Layers />}
        </span>
      ) : null}
      {photo.favourite === true ? (
        <span
          aria-hidden="true"
          className={cn(MARK, 'absolute start-2 bottom-2 z-2 group-data-selected/tile:opacity-0')}
        >
          <Heart />
        </span>
      ) : null}
      {photo.kind === 'video' ? (
        <span
          aria-hidden="true"
          className={cn(
            MARK,
            'absolute end-2 bottom-2 z-2 text-[12px] font-semibold tabular-nums group-data-selected/tile:opacity-0 [&_svg]:size-3',
          )}
        >
          {photo.duration}
          <Play />
        </span>
      ) : null}
    </div>
  );
};
PhotoTile.displayName = 'PhotoTile';

export { PhotoTile };
