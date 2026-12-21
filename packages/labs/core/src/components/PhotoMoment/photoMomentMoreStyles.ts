import { cva } from 'class-variance-authority';

const photoMomentMoreStyles = cva(
  'absolute inset-0 z-3 grid size-full place-items-center rounded-[calc(30px*var(--round))] bg-[color-mix(in_oklab,var(--color-void)_52%,transparent)] text-[19px] font-semibold text-(--photo-ink) tabular-nums [backdrop-filter:blur(6px)] focus-visible:outline-offset-[-3px]',
);

export { photoMomentMoreStyles };
