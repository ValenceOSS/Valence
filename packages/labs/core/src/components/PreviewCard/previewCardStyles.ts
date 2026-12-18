import { cva } from 'class-variance-authority';

const previewCardStyles = cva(
  'v-preview box-border border border-border bg-raised text-text [overflow-wrap:anywhere] [outline:0] will-change-[transform,clip-path]',
  {
    variants: {
      look: {
        plain:
          'w-[18rem] max-w-[calc(100vw-24px)] rounded-[14px] px-3.5 py-3 [font:13px/1.55_var(--sans)] *:animate-[rise_0.25s_ease-out_both] motion-reduce:*:[animation-name:fade]',
        list: 'flex min-w-[16rem] flex-col max-w-[min(24rem,calc(100vw-24px))] w-auto rounded-[14px] p-[5px] [font:13px/1.55_var(--sans)] *:animate-[rise_0.25s_ease-out_both] motion-reduce:*:[animation-name:fade]',
        media:
          'w-[26.5rem] max-w-[calc(100vw-24px)] rounded-[calc(var(--r)+6px)] p-1.5 [--r:calc(56px*var(--round))] [font:14px/1.55_var(--sans)] *:animate-[rise_0.25s_ease-out_both] motion-reduce:*:[animation-name:fade]',
        grouped:
          'max-w-[calc(100vw-24px)] relative h-[var(--popup-height,auto)] w-[var(--popup-width,auto)] rounded-[14px] p-0 [font:13px/1.55_var(--sans)] transition-[width,height] duration-[0.3s,0.3s] ease-[var(--ease-out),var(--ease-out)] *:animate-none motion-reduce:[transition:none]',
        groupedList:
          'flex min-w-[16rem] flex-col max-w-[min(24rem,calc(100vw-24px))] relative h-[var(--popup-height,auto)] w-[var(--popup-width,auto)] rounded-[14px] p-0 [font:13px/1.55_var(--sans)] transition-[width,height] duration-[0.3s,0.3s] ease-[var(--ease-out),var(--ease-out)] *:animate-none motion-reduce:[transition:none]',
      },
    },
  },
);

export { previewCardStyles };
