import { cva } from 'class-variance-authority';

const ratingStyles = cva(
  'group/rating inline-flex w-fit gap-(--g) align-middle [--g:2px] [--off:color-mix(in_srgb,var(--color-text)_16%,transparent)] [--on:light-dark(var(--color-lemon-mark),var(--color-lemon))] [--s:22px]',
  {
    variants: {
      size: {
        sm: '[--g:1px] [--s:16px]',
        md: '',
        lg: '[--g:4px] [--s:30px]',
      },
      readOnly: { true: 'relative', false: '-mx-[3px]' },
    },
  },
);

export { ratingStyles };
