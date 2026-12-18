import { cva } from 'class-variance-authority';

const codeTokenStyles = cva('', {
  variants: {
    kind: {
      plain: '',
      comment: 'text-muted italic',
      string: 'text-(--color-success-ink)',
      tag: 'text-(--color-info-ink)',
      attr: 'text-(--color-attention-ink)',
      keyword: 'text-(--color-error-ink)',
      number: 'text-(--color-warning-ink)',
      brace: 'text-muted',
    },
  },
});

export { codeTokenStyles };
