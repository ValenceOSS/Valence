import { cva } from 'class-variance-authority';

const scrollAreaViewportStyles = cva(
  'min-h-0 flex-1 max-h-[var(--max,none)] overscroll-contain rounded-[inherit] [outline:none] focus-visible:[box-shadow:inset_0_0_0_2px_var(--color-ring)]',
  {
    variants: {
      direction: {
        vertical:
          '[--bottom:min(var(--scroll-area-overflow-y-end,0px),var(--fade))] [--top:min(var(--scroll-area-overflow-y-start,0px),var(--fade))] [mask-image:linear-gradient(to_bottom,transparent,var(--opaque)_var(--top),var(--opaque)_calc(100%-var(--bottom)),transparent)]',
        horizontal:
          'pb-3.5 [--end:min(var(--scroll-area-overflow-x-end,0px),var(--fade))] [--start:min(var(--scroll-area-overflow-x-start,0px),var(--fade))] [mask-image:linear-gradient(to_right,transparent,var(--opaque)_var(--start),var(--opaque)_calc(100%-var(--end)),transparent)]',
      },
    },
  },
);

export { scrollAreaViewportStyles };
