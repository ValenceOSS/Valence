import { cva } from 'class-variance-authority';

const SLIDING =
  'absolute inset-y-0 start-0 end-auto w-[40%]! animate-[v-progress-slide_1.4s_cubic-bezier(0.77,0,0.175,1)_infinite] motion-reduce:animate-[v-progress-breathe_2s_ease-in-out_infinite] motion-reduce:[transform:translateX(75%)]';

const progressFillStyles = cva(
  'block bg-(--tone) transition-[width,background-color] duration-[0.5s,0.3s] ease-[var(--ease-out),ease] motion-reduce:transition-none motion-reduce:duration-0 motion-reduce:ease-[ease]',
  {
    variants: {
      shape: {
        bar: 'h-full rounded-[inherit]',
        wave: 'h-3 flex-none rounded-none [mask:var(--wave)_0_50%/32px_12px_repeat-x] animate-[v-progress-flow_1.2s_linear_infinite] motion-reduce:animate-none',
      },
      known: { true: '', false: '' },
    },
    compoundVariants: [
      { shape: 'bar', known: false, class: SLIDING },
      {
        shape: 'wave',
        known: false,
        class: 'static inset-y-0 start-0 end-auto w-auto! flex-1 [transform:none]',
      },
    ],
  },
);

export { progressFillStyles };
