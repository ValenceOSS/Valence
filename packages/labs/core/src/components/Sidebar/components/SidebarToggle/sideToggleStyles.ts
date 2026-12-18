import { cva } from 'class-variance-authority';

const sideToggleStyles = cva(
  'v-side-toggle [&&]:grid [&&]:size-8 [&&]:shrink-0 [&&]:cursor-pointer [&&]:place-items-center [&&]:rounded-[calc(32px*var(--round))] [&&]:[border:0] [&&]:[background:none] [&&]:text-muted [&&]:[transition:background-color_0.15s_ease,color_0.15s_ease] [&&:hover]:bg-wash [&&:hover]:text-text [&&:focus-visible]:[outline:2px_solid_var(--color-ring)] [&&:focus-visible]:outline-offset-1 [&&&.v-btn]:grid [&&&.v-btn]:size-8 [&&&.v-btn]:p-0 [&&&.v-btn]:[border:0] [&&&.v-btn]:rounded-[calc(32px*var(--round))] [&&&.v-btn]:text-muted [&&.v-btn>.v-btn-text]:contents',
);

export { sideToggleStyles };
