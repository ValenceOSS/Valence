import { cva } from 'class-variance-authority';

const spinnerGlyphStyles = cva('[stroke-dasharray:1_2]', {
  variants: {
    shown: {
      true: 'opacity-100 transition-[stroke-dashoffset,opacity] delay-[120ms,120ms] duration-[240ms,0s] ease-[cubic-bezier(0.23,1,0.32,1),linear] [stroke-dashoffset:0]',
      false: [
        'opacity-0 transition-[stroke-dashoffset,opacity] delay-[0s,160ms] duration-[160ms,0s] ease-[cubic-bezier(0.23,1,0.32,1),linear] [stroke-dashoffset:1.05]',
        'motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:duration-200 motion-reduce:ease-[ease] motion-reduce:[stroke-dashoffset:0]',
      ].join(' '),
    },
  },
});

export { spinnerGlyphStyles };
