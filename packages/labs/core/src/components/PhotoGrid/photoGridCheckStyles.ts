import { cva } from 'class-variance-authority';

const photoGridCheckStyles = cva(
  'grid size-7 place-items-center rounded-[999px] opacity-0 [transition:opacity_0.15s_ease] [corner-shape:round] group-hover/head:opacity-100 group-data-selecting/head:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100',
);

export { photoGridCheckStyles };
