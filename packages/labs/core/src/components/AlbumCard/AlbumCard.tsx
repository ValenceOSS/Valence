import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cn } from '@ValenceLabs/core/functions/cn';
import type { AlbumCardProps } from './AlbumCard.types';
import { albumCardStyles } from './albumCardStyles';

/** An album: its cover square above its name and a line about what's in it, the whole card opening the album. */
const AlbumCard = ({ title, cover, detail, onOpen, className }: AlbumCardProps) => (
  <Button
    variant="plain"
    morph={false}
    tooltip={false}
    className={cn(albumCardStyles(), className)}
    onClick={onOpen}
  >
    <span className="relative block aspect-square w-full overflow-hidden rounded-[calc(32px*var(--round))] bg-wash">
      <img
        className="block size-full object-cover [transition:scale_0.3s_var(--ease-out)] pointer-fine:group-hover/album:[scale:1.03] motion-reduce:[transition:none]"
        src={cover}
        alt=""
        loading="lazy"
        draggable={false}
      />
    </span>
    <span className="mt-2.5 block truncate text-[14px] leading-5 font-semibold">{title}</span>
    {detail === undefined ? null : (
      <span className="block truncate text-[12.5px] leading-[18px] font-normal text-muted">
        {detail}
      </span>
    )}
  </Button>
);
AlbumCard.displayName = 'AlbumCard';

export { AlbumCard };
