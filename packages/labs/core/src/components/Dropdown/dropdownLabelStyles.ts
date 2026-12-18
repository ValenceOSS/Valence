import { cva } from 'class-variance-authority';

const dropdownLabelStyles = cva(
  'dd-label flex-1 whitespace-nowrap group-data-current/item:font-semibold',
);

export { dropdownLabelStyles };
