import { cva } from 'class-variance-authority';

const segmentTrackStyles = cva(
  'v-segment-track inline-flex w-fit max-w-full shrink-0 items-center gap-0.5 rounded-[calc(34px*var(--round))] bg-wash p-[3px] [box-shadow:inset_0_0_0_1px_color-mix(in_oklab,var(--color-text)_6%,transparent)] [&>.v-btn]:[--h:28px] [&>.v-btn]:[--px:12px] [&>.v-btn]:[--fs:13px] [&>.v-btn]:[--radius:calc(28px*var(--round))] [&>.v-btn]:rounded-[calc(28px*var(--round))]',
);

export { segmentTrackStyles };
