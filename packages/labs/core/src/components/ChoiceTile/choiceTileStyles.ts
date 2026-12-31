import { cva } from "class-variance-authority";

const choiceTileStyles = cva(
  "v-choice-tile [corner-shape:round] relative isolate grid w-full whitespace-normal [&>.v-btn-text]:grid [&>.v-btn-text]:size-full [&>.v-btn-text]:place-items-center place-items-center overflow-hidden rounded-[calc(28px*var(--round))] bg-field text-text [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_8%,transparent)] transition-[background-color,transform] duration-[0.2s,var(--bounce-dur)] ease-[ease,var(--bounce-ease)] not-disabled:active:[transform:scale(0.97)] pointer-fine:hover:not-disabled:bg-wash-hover disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-[background-color]",
  {
    variants: {
      shape: {
        square: "aspect-square",
        wide: "min-h-20 px-4 py-3",
      },
    },
    defaultVariants: { shape: "square" },
  },
);

export { choiceTileStyles };
