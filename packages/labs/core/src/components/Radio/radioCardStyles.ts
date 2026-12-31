import { cva } from 'class-variance-authority';

const radioCardStyles = cva(
  'v-radio-card group/card [corner-shape:round] relative m-0 box-border flex min-w-0 cursor-pointer flex-col items-stretch gap-1.5 rounded-[calc(40px*var(--round))] border-0 bg-field p-1.5 pb-2 font-sans text-text [font:inherit] [-webkit-tap-highlight-color:transparent] [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_8%,transparent)] transition-[background-color,box-shadow,transform] duration-[0.2s,0.2s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] not-data-disabled:active:[transform:scale(0.96)] pointer-fine:hover:not-data-disabled:not-data-checked:bg-wash-hover focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)] data-checked:bg-wash-hover data-checked:[box-shadow:inset_0_0_0_1.5px_var(--color-text)] data-disabled:cursor-not-allowed data-disabled:opacity-40 motion-reduce:transition-[background-color,box-shadow]',
);

export { radioCardStyles };
