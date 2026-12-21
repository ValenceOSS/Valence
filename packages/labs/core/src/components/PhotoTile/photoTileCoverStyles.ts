import { cva } from 'class-variance-authority';

const photoTileCoverStyles = cva(
  'absolute inset-0 z-1 size-full rounded-none focus-visible:outline-offset-[-3px] active:not-data-disabled:not-data-[variant=link]:[transform:none]',
);

export { photoTileCoverStyles };
