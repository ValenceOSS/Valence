import { cva } from 'class-variance-authority';

const spinnerArcStyles = cva(
  [
    'transition-[stroke-dasharray,color] duration-[350ms,300ms] ease-[cubic-bezier(0.77,0,0.175,1),ease]',
    'motion-reduce:transition-opacity motion-reduce:duration-200 motion-reduce:ease-[ease]',
  ].join(' '),
  {
    variants: {
      shape: {
        open: '[stroke-dasharray:0.68_1]',
        known: '[stroke-dasharray:var(--amount)_1]',
        dotted: 'opacity-55 [stroke-dasharray:0.035_0.09]',
        closed: '[stroke-dasharray:1_0]',
      },
    },
  },
);

export { spinnerArcStyles };
