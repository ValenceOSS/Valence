import { cva } from 'class-variance-authority';

const radioSwatchStyles = cva(
  'v-radio-swatch [corner-shape:round] relative size-7 cursor-pointer rounded-[50%] m-0 box-border min-w-auto border-none p-0 [font:inherit] text-inherit [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_18%,transparent)] transition-[transform] duration-(--bounce-dur) ease-(--bounce-ease) group-data-[size=lg]/radios:size-9 group-data-[size=sm]/radios:size-[22px] active:[transform:scale(0.9)] active:duration-[0.12s] pointer-fine:hover:not-data-disabled:[transform:scale(1.1)] focus-visible:outline-offset-6 focus-visible:[outline:var(--focus-ring)] data-disabled:cursor-not-allowed data-disabled:opacity-35',
);

export { radioSwatchStyles };
