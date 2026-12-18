import { cva } from 'class-variance-authority';

const progressStyles = cva('v-progress grid w-20 gap-2 font-sans [--tone:var(--color-primary)]', {
  variants: {
    tone: {
      primary: '',
      quiet: '[--tone:color-mix(in_oklab,var(--color-muted)_70%,transparent)]',
      success: '[--tone:var(--color-success)]',
      warning: '[--tone:var(--color-warning)]',
      error: '[--tone:var(--color-error)]',
      info: '[--tone:var(--color-info)]',
      pending: '[--tone:var(--color-attention)]',
    },
    shape: { bar: '', wave: '[--wave:var(--progress-wave)]' },
    full: { true: 'w-full', false: '' },
  },
});

export { progressStyles };
