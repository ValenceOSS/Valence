import { cva } from 'class-variance-authority';

const chartStyles = cva(
  'relative block w-full text-(--tone) [&_svg]:block [&_svg]:overflow-visible',
  {
    variants: {
      tone: {
        accent: '[--tone:var(--color-accent)]',
        success: '[--tone:var(--color-success)]',
        info: '[--tone:var(--color-info)]',
        warning: '[--tone:var(--color-warning)]',
        attention: '[--tone:var(--color-attention)]',
        error: '[--tone:var(--color-error)]',
        quiet: '[--tone:var(--color-muted)]',
      },
    },
    defaultVariants: { tone: 'accent' },
  },
);

export { chartStyles };
