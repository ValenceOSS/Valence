import { cva } from 'class-variance-authority';

const photoTileStyles = cva(
  'group/tile relative size-full overflow-hidden bg-wash select-none [-webkit-touch-callout:none] [transition:background-color_0.2s_ease] data-selected:bg-[color-mix(in_oklab,var(--color-accent)_16%,transparent)]',
);

export { photoTileStyles };
