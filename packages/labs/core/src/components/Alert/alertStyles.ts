import { cva } from 'class-variance-authority';

const alertStyles = cva(
  'v-alert flex gap-3 rounded-[calc(60px*var(--round))] border px-4 py-3.5 font-sans text-text [@media(max-width:639px)]:flex-wrap',
  {
    variants: {
      tone: {
        quiet: 'border-border bg-raised [--ink:var(--color-muted)] [--tone:var(--color-muted)]',
        info: 'border-[color-mix(in_oklab,var(--tone)_30%,var(--color-border))] bg-[var(--ghost,color-mix(in_oklab,var(--tone)_9%,var(--color-raised)))] [--ink:var(--color-info-ink)] [--tone:var(--color-info)]',
        success:
          'border-[color-mix(in_oklab,var(--tone)_30%,var(--color-border))] bg-[var(--ghost,color-mix(in_oklab,var(--tone)_9%,var(--color-raised)))] [--ink:var(--color-success-ink)] [--tone:var(--color-success)]',
        warning:
          'border-[color-mix(in_oklab,var(--tone)_30%,var(--color-border))] bg-[var(--ghost,color-mix(in_oklab,var(--tone)_9%,var(--color-raised)))] [--ink:var(--color-warning-ink)] [--tone:var(--color-warning)]',
        error:
          'border-[color-mix(in_oklab,var(--tone)_30%,var(--color-border))] bg-[var(--ghost,color-mix(in_oklab,var(--tone)_9%,var(--color-raised)))] [--ink:var(--color-error-ink)] [--tone:var(--color-error)]',
      },
      detailed: { true: 'items-start', false: 'items-center' },
    },
  },
);

export { alertStyles };
