import { cva } from "class-variance-authority";

const segmentTrackStyles = cva(
  "v-segment-track inline-flex w-fit max-w-full shrink-0 items-center gap-0.5 bg-field [box-shadow:inset_0_0_0_1px_color-mix(in_oklab,var(--color-text)_6%,transparent)] [&>.v-btn]:[--fs:13px]",
  {
    variants: {
      size: {
        sm: "rounded-[calc(30px*var(--round))] p-0.5 [&>.v-btn]:[--h:26px] [&>.v-btn]:[--px:10px] [&>.v-btn]:[--radius:calc(26px*var(--round))] [&>.v-btn]:rounded-[calc(26px*var(--round))]",
        md: "rounded-[calc(34px*var(--round))] p-[3px] [&>.v-btn]:[--h:28px] [&>.v-btn]:[--px:12px] [&>.v-btn]:[--radius:calc(28px*var(--round))] [&>.v-btn]:rounded-[calc(28px*var(--round))]",
      },
    },
    defaultVariants: { size: "md" },
  },
);

export { segmentTrackStyles };
