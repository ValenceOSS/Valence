import { cva } from 'class-variance-authority';

const inputIconStyles = cva(
  'v-input-icon flex-none size-[calc(var(--fs)*1.15)] text-muted transition-[color] duration-150 ease-[ease] [.v-input:has(.v-input-control:focus)_&]:text-text [.v-input:has(.v-input-control[data-filled])_&]:text-text [.v-input.v-input:has(.v-input-control[readonly])_&]:text-muted',
);

export { inputIconStyles };
