import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { AlbumCardProps } from "@ValenceLabs/core/components/AlbumCard/AlbumCard.types";
import { albumCardStyles } from "@ValenceLabs/core/components/AlbumCard/albumCardStyles";

const LAYERS = [
  "z-3",
  "z-2 [rotate:-6deg] [translate:-5%_2%] [scale:0.9] pointer-fine:group-hover/album:[rotate:-11deg] pointer-fine:group-hover/album:[translate:-12%_3%]",
  "z-1 [rotate:6deg] [translate:5%_2%] [scale:0.9] pointer-fine:group-hover/album:[rotate:11deg] pointer-fine:group-hover/album:[translate:12%_3%]",
] as const;

/** An album as a little stack of its photos, which fans out when a pointer rests on it, above its name and a line about what's in it; the whole card opens the album. */
const AlbumCard = ({ title, covers, detail, onOpen, className }: AlbumCardProps) => (
  <Button
    variant="plain"
    morph={false}
    tooltip={false}
    className={cn(albumCardStyles(), className)}
    onClick={onOpen}
  >
    <span className="relative isolate mx-[8%] mt-[6%] mb-1 block aspect-[4/5]">
      {covers.slice(0, LAYERS.length).map((cover, n) => (
        <span
          key={cover}
          className={cn(
            "absolute inset-0 block overflow-hidden rounded-[calc(36px*var(--round))] bg-wash [box-shadow:var(--card-raised-shadow)] [transition:rotate_var(--bounce-dur)_var(--bounce-ease),translate_var(--bounce-dur)_var(--bounce-ease)] motion-reduce:[transition:none]",
            LAYERS[n],
          )}
        >
          <img
            className="block size-full object-cover"
            src={cover}
            alt=""
            loading="lazy"
            draggable={false}
          />
        </span>
      ))}
    </span>
    <span className="mt-3 block truncate text-center text-[14px] leading-5 font-semibold">
      {title}
    </span>
    {detail === undefined ? null : (
      <span className="block truncate text-center text-[12.5px] leading-[18px] font-normal text-muted">
        {detail}
      </span>
    )}
  </Button>
);
AlbumCard.displayName = "AlbumCard";

export { AlbumCard };
