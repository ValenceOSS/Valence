import { cva } from 'class-variance-authority';

const DASHED_ACROSS =
  'bg-transparent bg-[repeating-linear-gradient(to_right,var(--sep)_0_4px,transparent_4px_8px)]';
const DASHED_DOWN =
  'bg-transparent bg-[repeating-linear-gradient(to_bottom,var(--sep)_0_4px,transparent_4px_8px)]';

const separatorStyles = cva('m-0 flex-none border-none bg-(--sep) [--sep:var(--color-border)]', {
  variants: {
    orientation: {
      horizontal: 'h-px w-auto self-stretch',
      vertical: 'h-auto min-h-[1em] w-px self-stretch',
      labelled:
        'flex h-auto items-center gap-3 bg-transparent bg-none font-sans text-xs leading-none font-medium tracking-[0.02em] text-muted',
    },
    look: { line: '', dashed: '', fade: '' },
    inset: { none: '', menu: '', content: 'ms-11' },
  },
  compoundVariants: [
    { orientation: 'horizontal', look: 'dashed', class: DASHED_ACROSS },
    { orientation: 'vertical', look: 'dashed', class: DASHED_DOWN },
    {
      orientation: 'horizontal',
      look: 'fade',
      class:
        'bg-transparent bg-[linear-gradient(to_right,transparent,var(--sep)_20%,var(--sep)_80%,transparent)]',
    },
    {
      orientation: 'vertical',
      look: 'fade',
      class:
        'bg-transparent bg-[linear-gradient(to_bottom,transparent,var(--sep)_20%,var(--sep)_80%,transparent)]',
    },
    { orientation: 'horizontal', inset: 'menu', class: 'mx-1.5 my-1' },
    { orientation: 'vertical', inset: 'menu', class: 'm-1' },
  ],
});

export { separatorStyles };
