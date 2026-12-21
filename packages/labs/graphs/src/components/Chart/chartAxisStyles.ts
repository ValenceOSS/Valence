import { cva } from 'class-variance-authority';

const chartAxisStyles = cva(
  '[&_text]:font-sans [&_text]:leading-none [&_text]:font-medium [&_text]:tabular-nums [&_text]:[fill:var(--color-muted)]',
  {
    variants: {
      size: {
        chart: '[&_text]:text-[11px] [&_text]:leading-none',
        trend: '[&_text]:text-[12px] [&_text]:leading-none',
      },
    },
  },
);

export { chartAxisStyles };
