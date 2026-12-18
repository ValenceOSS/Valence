import { cva } from 'class-variance-authority';

const tooltipPositionerStyles = cva('z-90', {
  variants: {
    grouped: {
      true: 'h-(--positioner-height) w-(--positioner-width) max-w-(--available-width) [transition:top_0.2s_var(--ease-out),left_0.2s_var(--ease-out),right_0.2s_var(--ease-out),bottom_0.2s_var(--ease-out),transform_0.2s_var(--ease-out)] data-instant:[transition:none] motion-reduce:[transition:none]',
      false: '',
    },
  },
});

export { tooltipPositionerStyles };
