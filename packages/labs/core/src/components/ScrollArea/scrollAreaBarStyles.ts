import { cva } from 'class-variance-authority';

const scrollAreaBarStyles = cva(
  [
    'group/bar flex touch-none p-0.5 transition-opacity duration-200 ease-[ease] select-none motion-reduce:transition-none motion-reduce:duration-0',
    "before:absolute before:-z-1 before:rounded-[999px] before:bg-[color-mix(in_oklab,var(--color-text)_7%,transparent)] before:[corner-shape:round] before:content-['']",
  ].join(' '),
  {
    variants: {
      orientation: {
        vertical:
          'end-0 top-1 bottom-1 w-3 justify-center before:inset-x-1 before:inset-y-0.5 group-not-data-has-overflow-y/scroll:pointer-events-none group-not-data-has-overflow-y/scroll:opacity-0!',
        horizontal:
          'inset-x-0 bottom-0 h-3 items-center before:inset-x-0.5 before:inset-y-1 group-not-data-has-overflow-x/scroll:pointer-events-none group-not-data-has-overflow-x/scroll:opacity-0!',
      },
      disabled: { true: 'opacity-40', false: '' },
    },
    compoundVariants: [
      {
        orientation: 'vertical',
        disabled: false,
        class: 'opacity-0 group-hover/scroll:opacity-100 data-scrolling:opacity-100',
      },
      { orientation: 'horizontal', disabled: false, class: 'opacity-100' },
    ],
  },
);

export { scrollAreaBarStyles };
