import { cva } from 'class-variance-authority';

const tooltipStyles = cva(
  'box-border max-w-[min(32rem,calc(100vw-2rem))] origin-(--transform-origin) rounded-[calc(8px*var(--round)+2px)] bg-text [font:500_12px/16px_var(--sans)] text-pretty text-surface [box-shadow:var(--tooltip-shadow)] data-ending-style:opacity-0 data-ending-style:[scale:0.95] data-starting-style:opacity-0 data-starting-style:[scale:0.8] motion-reduce:data-ending-style:[scale:1] motion-reduce:data-starting-style:[scale:1] [&_.v-kbd-key]:[--cap:color-mix(in_oklab,var(--color-surface)_12%,transparent)] [&_.v-kbd-key]:[--edge:color-mix(in_oklab,var(--color-surface)_22%,transparent)] [&_.v-kbd-key]:[--ink:var(--color-surface)]',
  {
    variants: {
      grouped: {
        false:
          'px-2.5 py-1.5 transition-[opacity,scale] duration-[0.15s,0.3s] ease-[var(--ease-out),var(--ease-bounce)] data-instant:duration-0 data-ending-style:ease-[var(--ease-out),var(--ease-out)] data-ending-style:not-data-instant:duration-[0.1s,0.1s] motion-reduce:transition-[opacity]! motion-reduce:ease-[ease]! motion-reduce:not-data-instant:duration-[0.1s]! motion-reduce:data-ending-style:duration-[0.1s]!',
        true: 'relative h-[var(--popup-height,auto)] w-[var(--popup-width,auto)] p-0 transition-[opacity,scale,width,height] duration-[0.15s,0.3s,0.2s,0.2s] ease-[var(--ease-out),var(--ease-bounce),var(--ease-out),var(--ease-out)] data-arrow:overflow-visible motion-reduce:transition-[opacity]! motion-reduce:ease-[ease]! motion-reduce:duration-[0.1s]!',
      },
    },
  },
);

export { tooltipStyles };
