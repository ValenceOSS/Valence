import { cva } from 'class-variance-authority';

const resizableEdgeStyles = cva(
  'group/edge absolute inset-y-0 z-20 flex w-4 cursor-col-resize touch-none items-center justify-center [outline:none] select-none [-webkit-tap-highlight-color:transparent]',
  {
    variants: {
      edge: { start: '', end: '' },
      folded: { true: '', false: '' },
    },
    compoundVariants: [
      { edge: 'end', folded: false, class: '-end-2' },
      { edge: 'start', folded: false, class: '-start-2' },
      { edge: 'end', folded: true, class: 'end-0' },
      { edge: 'start', folded: true, class: 'start-0' },
    ],
  },
);

export { resizableEdgeStyles };
