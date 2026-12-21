import { cva } from 'class-variance-authority';

const sliderFillStyles = cva(
  'v-slider-fill rounded-[999px] bg-(--fill) transition-[scale] duration-[0.24s] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-[ease]',
  {
    variants: {
      segmented: {
        true: 'opacity-0',
        false:
          'group-not-data-disabled/slider:group-[:hover]/control:[scale:1_1.5] group-data-dragging/slider:[scale:1_1.5]',
      },
    },
  },
);

export { sliderFillStyles };
