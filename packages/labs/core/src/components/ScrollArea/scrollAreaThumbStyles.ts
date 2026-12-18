import { cva } from 'class-variance-authority';

const scrollAreaThumbStyles = cva(
  [
    'rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_28%,transparent)] [corner-shape:round]',
    'transition-[width,height,background-color] duration-150 ease-[var(--ease-out),var(--ease-out),ease] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]',
    'group-hover/bar:bg-[color-mix(in_oklab,var(--color-text)_42%,transparent)]',
  ].join(' '),
  {
    variants: {
      orientation: {
        vertical: 'w-1 group-hover/bar:w-1.5 active:w-2',
        horizontal: 'h-1 group-hover/bar:h-1.5 active:h-2',
      },
    },
  },
);

export { scrollAreaThumbStyles };
