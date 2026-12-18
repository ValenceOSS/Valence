import { cva } from 'class-variance-authority';

const ageRatingStyles = cva('inline-flex flex-none items-center align-middle select-none', {
  variants: {
    picture: {
      sm: 'h-[22px] w-auto object-contain',
      md: 'h-7 w-auto object-contain',
      lg: 'h-9 w-auto object-contain',
    },
  },
});

export { ageRatingStyles };
