import { cva } from 'class-variance-authority';

const spinnerStyles = cva(
  'v-spinner inline-flex size-(--size) flex-none align-middle text-current [--amount:0] [--size:24px]',
  {
    variants: {
      size: { xs: '[--size:12px]', sm: '[--size:16px]', md: '', lg: '[--size:32px]' },
      status: {
        pending: '',
        running: '',
        done: 'text-success-ink',
        failed: 'text-error-ink',
        cancelled: 'text-muted',
      },
    },
  },
);

export { spinnerStyles };
