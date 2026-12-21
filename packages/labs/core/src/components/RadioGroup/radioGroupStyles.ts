import { cva } from 'class-variance-authority';

const radioGroupStyles = cva('group/radios grid gap-2', {
  variants: {
    size: {
      sm: '[--b:16px] [--fs:13.5px]',
      md: '[--b:18px] [--fs:14.5px]',
      lg: '[--b:22px] [--fs:16px]',
    },
  },
});

export { radioGroupStyles };
