import { cva } from 'class-variance-authority';

const progressRestStyles = cva(
  [
    'relative h-1 min-w-0 flex-1 rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_14%,transparent)]',
    "after:absolute after:end-0 after:top-0 after:size-1 after:rounded-[50%] after:bg-(--tone) after:[corner-shape:round] after:content-['']",
  ].join(' '),
  {
    variants: {
      thin: { true: 'h-[3px]', false: '' },
      gone: { true: 'hidden', false: '' },
    },
  },
);

export { progressRestStyles };
