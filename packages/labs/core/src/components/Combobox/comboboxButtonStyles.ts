import { cva } from 'class-variance-authority';

const comboboxButtonStyles = cva(
  'v-cb-btn min-w-auto m-0 p-0 border-0 bg-transparent appearance-none box-content [corner-shape:round] [font:inherit] [letter-spacing:inherit] [word-spacing:inherit] [text-transform:inherit] [text-indent:inherit] [text-shadow:inherit] [text-align:inherit] [line-height:inherit] [outline:none] flex-none grid place-items-center size-[calc(var(--h)*0.62)] rounded-[calc(var(--h)*0.62*var(--round))] text-muted cursor-pointer transition-[background-color,color,transform] duration-[0.15s,0.15s,var(--bounce-dur)] ease-[ease,ease,var(--bounce-ease)] [&_svg]:size-[calc(var(--fs)*1.05)] focus-visible:[outline:var(--focus-ring)] pointer-fine:hover:bg-wash pointer-fine:hover:text-text active:[transform:scale(0.9)] active:[transition-duration:0.15s,0.15s,0.1s] [.v-cb_&:last-child]:me-[calc(var(--px)*-0.55)]',
);

export { comboboxButtonStyles };
