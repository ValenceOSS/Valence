import { cva } from 'class-variance-authority';

const skeletonStyles = cva(
  [
    'block h-4 w-full flex-none rounded-[calc(60px*var(--round))]',
    '[--base:color-mix(in_oklab,var(--color-text)_8%,transparent)] [--shine:color-mix(in_oklab,var(--color-text)_14%,transparent)]',
    'bg-(--base) bg-[linear-gradient(100deg,var(--base)_40%,var(--shine)_50%,var(--base)_60%)] bg-size-[300%_100%] bg-fixed',
    'animate-[v-skeleton-shine_1.8s_linear_infinite]',
    'motion-reduce:animate-[v-skeleton-breathe_2.4s_ease-in-out_infinite] motion-reduce:bg-none motion-reduce:bg-scroll motion-reduce:bg-auto',
  ].join(' '),
  {
    variants: {
      shape: {
        card: '',
        soft: 'rounded-[calc(56px*var(--round))]',
        round: 'aspect-square h-auto rounded-[50%] [corner-shape:round]',
        text: 'h-[0.7em] min-h-2.5 rounded-[999px]',
      },
    },
  },
);

export { skeletonStyles };
