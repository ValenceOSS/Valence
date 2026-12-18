import { cva } from 'class-variance-authority';

const progressTrackStyles = cva('v-progress-track relative', {
  variants: {
    shape: {
      bar: 'h-1.5 overflow-hidden rounded-[999px] bg-[color-mix(in_oklab,var(--color-text)_10%,transparent)]',
      wave: 'flex h-3 items-center gap-1.5 overflow-visible rounded-none bg-transparent',
    },
    thin: { true: '', false: '' },
  },
  compoundVariants: [
    { shape: 'bar', thin: true, class: 'h-1' },
    { shape: 'wave', thin: true, class: 'h-2.5' },
  ],
});

export { progressTrackStyles };
