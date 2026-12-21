import { cva } from 'class-variance-authority';

const photoTileCheckStyles = cva(
  'absolute end-1.5 top-1.5 z-2 grid size-8 place-items-center rounded-[calc(22px*var(--round))] bg-(--glass-fill) opacity-0 [backdrop-filter:blur(14px)_saturate(1.6)] [transition:opacity_0.15s_ease] group-hover/tile:opacity-100 group-data-selecting/tile:opacity-100 group-data-selected/tile:opacity-100 focus-visible:opacity-100 focus-visible:outline-offset-1',
);

export { photoTileCheckStyles };
