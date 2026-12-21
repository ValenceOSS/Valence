import { cva } from 'class-variance-authority';

const photoTileCheckStyles = cva(
  'absolute start-1 top-1 z-2 grid size-9 place-items-center rounded-[999px] opacity-0 [transition:opacity_0.15s_ease] group-hover/tile:opacity-100 group-data-selecting/tile:opacity-100 focus-visible:opacity-100 focus-visible:outline-offset-[-4px] [corner-shape:round] active:not-data-disabled:not-data-[variant=link]:[transform:scale(0.9)]',
);

export { photoTileCheckStyles };
