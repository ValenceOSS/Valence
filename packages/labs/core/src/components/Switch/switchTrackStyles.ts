import { cva } from 'class-variance-authority';

const switchTrackStyles = cva(
  [
    'v-switch-track relative box-border flex min-w-auto [corner-shape:round] h-(--h) w-(--w) flex-none items-center rounded-[999px] bg-(--off) p-(--pad) [--pad:calc((var(--h)-var(--kh))/2)]',
    '[box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_10%,transparent)] data-invalid:[box-shadow:inset_0_0_0_1.5px_var(--color-error-mark)]',
    'transition-[background-color,transform] duration-[0.2s,var(--bounce-dur)] ease-[ease,var(--bounce-ease)]',
    'group-not-data-disabled/switch:group-active/switch:[transform:scale(0.94)] group-not-data-disabled/switch:group-active/switch:[transition-duration:0.2s,0.1s]',
    "after:absolute after:-inset-2 after:content-[''] data-checked:bg-(--on)",
    'focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)]',
  ].join(' '),
  {
    variants: {
      first: { true: '-order-1', false: '' },
      described: { true: 'mt-[calc((var(--fs)*1.35-var(--h))/2+1px)]', false: '' },
    },
  },
);

export { switchTrackStyles };
