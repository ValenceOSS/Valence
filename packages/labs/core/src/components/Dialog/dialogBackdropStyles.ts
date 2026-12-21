import { cva } from 'class-variance-authority';

const dialogBackdropStyles = cva(
  'fixed inset-0 z-50 bg-(--dialog-scrim) [backdrop-filter:blur(12px)] [transition:opacity_0.2s_cubic-bezier(0.23,1,0.32,1)] [&:is([data-starting-style],[data-ending-style])]:opacity-0 [&&[data-ending-style]]:[transition-duration:0.15s] [&&[data-ending-style]]:[transition-timing-function:cubic-bezier(0.77,0,0.175,1)] [&&&[data-instant]]:[transition:none] motion-reduce:[transition:opacity_0.15s_ease] [&&[data-contained]]:absolute [&&[data-contained]]:z-40',
);

export { dialogBackdropStyles };
