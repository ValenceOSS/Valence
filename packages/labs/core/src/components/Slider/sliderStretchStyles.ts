import { cva } from 'class-variance-authority';

const sliderStretchStyles = cva(
  'absolute inset-y-0 bg-[color-mix(in_srgb,var(--color-peach)_75%,transparent)] transition-[scale] duration-[0.24s] ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-[ease]',
  {
    variants: {
      inSegment: {
        true: 'rounded-none',
        false:
          'rounded-[999px] group-not-data-disabled/slider:group-[:hover]/control:[scale:1_1.5] group-data-dragging/slider:[scale:1_1.5]',
      },
    },
  },
);

export { sliderStretchStyles };
