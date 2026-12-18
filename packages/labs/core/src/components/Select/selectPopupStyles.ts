import { cva } from 'class-variance-authority';

const selectPopupStyles = cva(
  'v-select-popup min-w-(--anchor-width) max-h-[min(var(--available-height),360px)] overflow-x-hidden overflow-y-auto overscroll-contain',
);

export { selectPopupStyles };
