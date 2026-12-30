import { cva } from 'class-variance-authority';

const dropdownPositionerStyles = cva(
  'pointer-events-auto z-55 [filter:var(--popover-shadow)] [outline:0]',
);

export { dropdownPositionerStyles };
