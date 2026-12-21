import { cva } from 'class-variance-authority';

const sliderTrackStyles = cva(
  "v-slider-track [&::before]:[corner-shape:round] relative h-(--bar) flex-1 before:absolute before:inset-0 before:rounded-[999px] before:bg-(--off) before:transition-[scale] before:duration-[0.24s] before:ease-[cubic-bezier(0.23,1,0.32,1)] before:content-[''] motion-reduce:before:transition-opacity motion-reduce:before:duration-150 motion-reduce:before:ease-[ease]",
  {
    variants: {
      segmented: {
        true: 'before:opacity-0',
        false:
          'group-not-data-disabled/slider:group-[:hover]/control:before:[scale:1_1.5] group-data-dragging/slider:before:[scale:1_1.5]',
      },
    },
  },
);

export { sliderTrackStyles };
