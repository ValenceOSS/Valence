import { cva } from 'class-variance-authority';

const radioStyles = cva(
  'group/radio inline-flex cursor-pointer gap-2.5 font-sans text-(length:--fs) leading-[1.35] font-normal text-text select-none [-webkit-tap-highlight-color:transparent] data-disabled:cursor-not-allowed data-disabled:opacity-50',
  {
    variants: {
      described: {
        true: 'items-start',
        false: 'items-center',
      },
    },
  },
);

export { radioStyles };
