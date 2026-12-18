import { cva } from 'class-variance-authority';

const sliderStyles = cva(
  'group/slider v-slider relative w-full min-w-[120px] [--bar:6px] [--fill:var(--color-text)] [--kh:14px] [--knob:var(--color-white)] [--kw:32px] [--off:color-mix(in_srgb,var(--color-text)_16%,transparent)] [--pointed:color-mix(in_srgb,var(--color-text)_35%,transparent)]',
  {
    variants: {
      slim: { true: '[--bar:3px] [--kh:12px] [--kw:12px]', false: '' },
      tone: {
        page: '',
        overlay:
          '[--fill:var(--color-white)] [--knob:var(--color-white)] [--off:var(--slider-overlay-off)] [--pointed:var(--slider-overlay-pointed)]',
      },
    },
  },
);

export { sliderStyles };
