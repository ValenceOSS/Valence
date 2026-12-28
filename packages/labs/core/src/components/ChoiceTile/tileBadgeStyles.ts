import { cva } from 'class-variance-authority';

const tileBadgeStyles = cva(
  'v-tile-badge [corner-shape:round] grid size-12 place-items-center rounded-[50%] bg-raised text-text [box-shadow:inset_0_0_0_1px_color-mix(in_srgb,var(--color-text)_8%,transparent)] transition-[transform] duration-(--bounce-dur) ease-(--bounce-ease) motion-reduce:transition-none',
);

export { tileBadgeStyles };
