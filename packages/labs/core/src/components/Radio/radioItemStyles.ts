import { cva } from 'class-variance-authority';

const radioItemStyles = cva(
  'group/item relative box-border flex cursor-pointer font-sans text-(length:--fs) leading-[1.35] font-normal text-text m-0 box-border min-w-auto border-0 p-0 [-webkit-tap-highlight-color:transparent] transition-[background-color,box-shadow,transform] duration-[0.2s,0.2s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] not-data-disabled:active:[transform:scale(0.985)] pointer-fine:hover:not-data-disabled:not-data-checked:bg-wash focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)] data-disabled:cursor-not-allowed data-disabled:opacity-50 [corner-shape:round]',
  {
    variants: {
      look: {
        rows: 'items-center gap-3 rounded-[calc(44px*var(--round))] px-3 py-2.5 data-checked:bg-wash-hover',
        tiles:
          'flex-col items-start gap-2 rounded-[calc(56px*var(--round))] bg-[color-mix(in_srgb,var(--color-raised)_60%,transparent)] p-3.5 [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_12%,transparent)] data-checked:[box-shadow:inset_0_0_0_1.5px_var(--color-text)]',
      },
    },
  },
);

export { radioItemStyles };
