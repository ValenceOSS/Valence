import { cva } from 'class-variance-authority';

const radioPictureStyles = cva(
  'v-radio-picture group/pic [corner-shape:round] relative m-0 box-border flex min-w-0 cursor-pointer flex-col items-center gap-2 rounded-[calc(24px*var(--round))] border-0 bg-transparent p-0 text-text [font:inherit] [-webkit-tap-highlight-color:transparent] focus-visible:outline-offset-4 focus-visible:[outline:var(--focus-ring)] data-disabled:cursor-not-allowed data-disabled:opacity-40',
);

export { radioPictureStyles };
