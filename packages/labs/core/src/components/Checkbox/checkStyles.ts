import { cva } from 'class-variance-authority';

const checkStyles = cva(
  'group/check v-check font-sans text-(length:--fs) leading-[1.35] font-normal text-text select-none [-webkit-tap-highlight-color:transparent] data-disabled:cursor-not-allowed data-disabled:opacity-50 has-data-readonly:cursor-default data-parent:[[data-slot=check-items]>&]:border-b data-parent:[[data-slot=check-items]>&]:border-[color-mix(in_srgb,var(--color-text)_10%,transparent)] data-parent:[[data-slot=check-items]>&]:pb-2.5',
  {
    variants: {
      size: {
        sm: 'gap-2 [--b:16px] [--fs:13.5px]',
        md: 'gap-2.5 [--b:18px] [--fs:14.5px]',
        lg: 'gap-3 [--b:22px] [--fs:16px]',
      },
      look: {
        plain: 'inline-flex',
        card: 'flex rounded-[calc(48px*var(--round))] bg-raised px-3.5 py-3 [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_12%,transparent)] transition-[box-shadow,background-color,transform] duration-[0.15s,0.15s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] not-data-disabled:active:[transform:scale(0.985)] pointer-fine:hover:not-data-disabled:bg-[color-mix(in_srgb,var(--color-text)_4%,var(--color-raised))] has-data-checked:[box-shadow:inset_0_0_0_1.5px_var(--color-text)] has-focus-visible:outline-offset-(--focus-offset) has-focus-visible:[outline:var(--focus-ring)]',
      },
      described: {
        true: 'items-start',
        false: 'items-center',
      },
      mark: {
        true: 'pointer-events-none cursor-[inherit]',
        false: 'cursor-pointer',
      },
    },
  },
);

export { checkStyles };
