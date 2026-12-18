import { cva } from 'class-variance-authority';

const selectChevStyles = cva(
  'v-select-chev flex flex-none me-[calc(var(--px)*-0.25)] text-muted [&_svg]:size-[calc(var(--fs)*1.05)] [.v-select[data-readonly]_&]:hidden',
);

export { selectChevStyles };
