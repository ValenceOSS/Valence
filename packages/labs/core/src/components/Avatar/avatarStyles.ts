import { cva } from 'class-variance-authority';

const avatarStyles = cva(
  'v-avatar relative inline-flex size-(--size) flex-none items-center justify-center rounded-[50%] [corner-shape:round] bg-(--avatar) align-middle font-sans text-[length:calc(var(--size)*0.4)] font-semibold [line-height:1] tracking-[-0.01em] text-avatar-ink select-none [--avatar:var(--color-stone)] [--edge:85.4%] after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:[corner-shape:inherit] after:[box-shadow:inset_0_0_0_1px_color-mix(in_oklab,var(--color-text)_10%,transparent)] after:content-[""]',
  {
    variants: {
      size: {
        xs: '[--size:20px] text-[9px]',
        sm: '[--size:24px] text-[10px]',
        md: '[--size:32px]',
        lg: '[--size:40px]',
        xl: '[--size:64px]',
      },
      shape: {
        round: '',
        squircle: 'rounded-[calc(var(--size)*0.42)]! [corner-shape:squircle] [--edge:93%]',
      },
      count: {
        true: 'text-[length:calc(var(--size)*0.34)] text-text [--avatar:var(--color-raised)]',
        false: '',
      },
    },
    compoundVariants: [
      { count: true, size: 'xs', className: 'text-[8px]' },
      { count: true, size: 'sm', className: 'text-[9px]' },
    ],
    defaultVariants: { size: 'md', shape: 'round', count: false },
  },
);

export { avatarStyles };
