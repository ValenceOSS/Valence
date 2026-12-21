import { cva } from 'class-variance-authority';

const inputControlStyles = cva(
  'v-input-control box-content m-0 flex-1 min-w-0 h-full border-0 bg-transparent p-0 appearance-none [outline:none]! [corner-shape:round] [font:inherit] text-inherit caret-accent [letter-spacing:inherit] [word-spacing:inherit] [text-transform:inherit] [text-indent:inherit] [text-shadow:inherit] [text-align:inherit] [line-height:inherit] [cursor:inherit] [text-rendering:inherit] placeholder:text-muted placeholder:opacity-100 disabled:cursor-not-allowed [&[type=number]]:[-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-search-cancel-button]:appearance-none [&[readonly]]:caret-transparent [&[readonly]]:select-none [&[readonly]]:pointer-events-none [&[readonly]]:text-ellipsis [.v-input[data-code]_&]:font-mono [.v-input[data-code]_&]:text-[calc(var(--fs)*0.92)] [.v-input[data-fit]_&]:text-center',
);

export { inputControlStyles };
