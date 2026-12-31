import { cva } from 'class-variance-authority';

const switchStyles = cva(
  [
    'group/switch v-switch inline-flex cursor-pointer items-center gap-3 font-sans text-(length:--fs) leading-[1.35] font-normal text-text select-none [-webkit-tap-highlight-color:transparent]',
    '[--fs:14.5px] [--gap:max(4px,calc(var(--h)*0.14))] [--h:26px] [--kh:calc(var(--h)-var(--gap)*2)] [--knob-off:var(--color-white)] [--knob-on:var(--ghost-mark-on,light-dark(color-mix(in_oklab,var(--color-text)_10%,var(--color-raised)),var(--color-text)))] [--kw:calc(var(--h)*1.231)] [--off:var(--ghost-track,color-mix(in_srgb,var(--color-muted)_25%,transparent))] [--on:var(--ghost-mark,light-dark(var(--color-text),var(--color-field)))] [--w:calc(var(--h)*2.15)]',
    'data-disabled:cursor-not-allowed data-disabled:opacity-50 has-data-readonly:cursor-default',
  ].join(' '),
  {
    variants: {
      size: {
        xs: '',
        sm: '[--h:30px]',
        md: '[--fs:15px] [--h:36px]',
        lg: 'gap-3.5 [--fs:16px] [--h:44px]',
        xl: 'gap-4 [--fs:17px] [--h:56px]',
      },
      tone: {
        page: '',
        overlay:
          'text-white [--knob-off:var(--color-white)] [--knob-on:var(--switch-overlay-knob)] [--off:var(--switch-overlay-off)] [--on:var(--color-white)]',
      },
      look: {
        plain: '',
        row: 'flex w-full rounded-[calc(44px*var(--round))] px-3 py-2.5 transition-[background-color] duration-150 ease-[ease] pointer-fine:hover:not-data-disabled:bg-wash',
      },
      described: { true: 'items-start', false: '' },
    },
  },
);

export { switchStyles };
