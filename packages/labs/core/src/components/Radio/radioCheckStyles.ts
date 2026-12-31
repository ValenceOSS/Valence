import { cva } from 'class-variance-authority';

const radioCheckStyles = cva(
  'v-radio-check [corner-shape:round] grid size-5 flex-none place-items-center rounded-[50%] bg-[var(--ghost-mark,light-dark(var(--color-primary),var(--color-field)))] text-[var(--ghost-mark-on,light-dark(var(--color-on-primary),var(--color-text)))] opacity-0 [transform:scale(0)] transition-[transform,opacity] duration-[0.15s,0.15s] ease-[ease-out,ease] data-checked:opacity-100 data-checked:[transform:scale(1)] data-checked:duration-[0.35s,0.1s] data-checked:ease-[var(--bounce-ease),ease] motion-reduce:transition-[opacity]! motion-reduce:duration-[0.15s]! motion-reduce:ease-[ease]! [&>svg]:size-[13px] [&>svg]:[stroke-width:2.6]',
  {
    variants: {
      look: {
        rows: '',
        tiles:
          'absolute end-3 top-3 [.v-radio-picture:has(>:not(svg))~&]:top-auto [.v-radio-picture:has(>:not(svg))~&]:end-3.5 [.v-radio-picture:has(>:not(svg))~&]:bottom-3.5',
      },
    },
  },
);

export { radioCheckStyles };
