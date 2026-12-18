import { cva } from 'class-variance-authority';

const ratingStarStyles = cva(
  'group/star relative box-content grid min-w-auto [corner-shape:round] place-items-center rounded-[8px] text-(--off) transition-[color] duration-200 ease-[ease] [-webkit-tap-highlight-color:transparent]',
  {
    variants: {
      readOnly: {
        true: 'cursor-default p-0',
        false: [
          'cursor-pointer p-[3px] data-lit:text-(--on)',
          'focus-visible:outline-offset-0 focus-visible:[outline:var(--focus-ring)]',
          'data-disabled:cursor-not-allowed data-disabled:opacity-45',
          'group-data-previewing/rating:data-lit:not-data-chosen:text-[color-mix(in_srgb,var(--on)_70%,transparent)]',
          'group-has-data-invalid/rating:not-data-lit:text-error-ink',
        ].join(' '),
      },
    },
  },
);

export { ratingStarStyles };
