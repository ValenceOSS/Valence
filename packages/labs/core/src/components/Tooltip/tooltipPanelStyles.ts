import { cva } from 'class-variance-authority';

const tooltipPanelStyles = cva(
  'v-tooltip-panel pointer-events-none box-border flex max-w-[min(24rem,calc(100vw-24px))] min-w-[220px] origin-(--transform-origin) flex-col rounded-[14px] border border-border bg-raised p-1 [font:500_13px/1.35_var(--sans)] text-text [box-shadow:var(--tooltip-panel-shadow)] transition-[opacity,scale] duration-[0.15s,0.3s] ease-[var(--ease-out),var(--ease-bounce)] data-ending-style:opacity-0 data-ending-style:[scale:0.96] data-ending-style:duration-[0.1s,0.1s] data-ending-style:ease-[var(--ease-out),var(--ease-out)] data-starting-style:opacity-0 data-starting-style:[scale:0.88] motion-reduce:transition-[opacity]! motion-reduce:ease-[ease]! motion-reduce:duration-[0.1s]! motion-reduce:data-ending-style:[scale:1] motion-reduce:data-starting-style:[scale:1]',
);

export { tooltipPanelStyles };
