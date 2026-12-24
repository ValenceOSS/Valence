import { cva } from 'class-variance-authority';

const rollStyles = cva(
  'v-roll inline-flex items-baseline overflow-hidden py-0.5 text-(length:--num-size) leading-[1.2] font-semibold tracking-[-0.02em] whitespace-pre text-text tabular-nums pointer-events-none',
);

export { rollStyles };
