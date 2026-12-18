import { cva } from 'class-variance-authority';

const dropdownHighlightStyles = cva(
  'dd-hl pointer-events-none absolute top-0 z-0 size-0 rounded-(--item-r) bg-wash opacity-0 [left:0] [transition:transform_0.2s_var(--out-ease),height_0.2s_var(--out-ease),width_0.2s_var(--out-ease),background-color_0.2s_ease,opacity_0.15s_ease] data-on:opacity-100 data-[tone=error]:bg-[color-mix(in_oklab,var(--color-error)_18%,transparent)] motion-reduce:[transition:opacity_0.15s_ease,background-color_0.15s_ease]',
);

export { dropdownHighlightStyles };
