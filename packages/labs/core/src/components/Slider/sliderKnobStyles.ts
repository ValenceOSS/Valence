import { cva } from 'class-variance-authority';

const sliderKnobStyles = cva(
  [
    'v-slider-knob [corner-shape:round] block h-(--kh) w-(--kw) rounded-[999px] bg-(--knob) [box-shadow:var(--slider-knob-shadow)]',
    'transition-[scale,transform,opacity] duration-[0.2s,var(--bounce-dur),0.15s] ease-[cubic-bezier(0.23,1,0.32,1),var(--bounce-ease),ease]',
    'group-focus-visible/handle:[box-shadow:0_0_0_2px_var(--color-surface,var(--color-black)),0_0_0_4px_var(--color-ring),var(--slider-knob-lift)]',
    'group-data-dragging/handle:[transform:scale(1.15)]!',
    'motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-[ease] motion-reduce:[scale:1]!',
  ].join(' '),
  {
    variants: {
      reveal: {
        true: 'group-not-data-dragging/slider:opacity-0 group-not-data-dragging/slider:[transform:scale(0.6)] group-[:hover]/control:opacity-100! group-[:hover]/control:[transform:scale(1)]! group-focus-visible/handle:opacity-100! group-focus-visible/handle:[transform:scale(1)]!',
        false:
          'pointer-fine:group-not-data-disabled/slider:group-hover/control:[transform:scale(1.1)]',
      },
    },
  },
);

export { sliderKnobStyles };
