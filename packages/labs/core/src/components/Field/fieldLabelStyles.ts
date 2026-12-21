import { cva } from 'class-variance-authority';

const fieldLabelStyles = cva(
  'font-sans text-[13.5px] leading-[1.3] font-semibold text-text group-data-disabled/field:text-muted data-disabled:text-muted',
);

export { fieldLabelStyles };
