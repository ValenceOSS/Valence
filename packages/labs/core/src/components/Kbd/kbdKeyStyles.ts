import { cva } from 'class-variance-authority';

const kbdKeyStyles = cva(
  [
    'v-kbd-key box-border inline-flex h-(--k) min-w-(--k) items-center justify-center rounded-[calc(var(--k)*var(--round))] border border-(--edge) bg-(--cap) px-[7px] py-0 text-(color:--ink)',
    'font-sans text-[11.5px] leading-none font-semibold tabular-nums',
    '[--cap:var(--color-raised)] [--edge:color-mix(in_oklab,var(--color-text)_16%,transparent)] [--ink:var(--color-muted)] [--k:22px]',
  ].join(' '),
  {
    variants: {
      size: { md: '', sm: 'px-[5px] text-[10.5px] leading-none [--k:18px]' },
      variant: {
        secondary: '',
        outline:
          '[--cap:transparent] [--edge:color-mix(in_oklab,var(--color-text)_28%,transparent)]',
        dashed:
          'border-dashed [--cap:transparent] [--edge:color-mix(in_oklab,var(--color-text)_34%,transparent)]',
        ghost: 'border-transparent [--cap:var(--color-wash)]',
      },
      tone: {
        page: '',
        overlay:
          '[--cap:var(--kbd-overlay-cap)] [--edge:var(--kbd-overlay-edge)] [--ink:var(--kbd-overlay-ink)]',
      },
      wide: { true: 'tracking-[0.02em]', false: 'w-(--k)' },
      symbol: { true: 'text-[14px] leading-none', false: '' },
      look: {
        cap: '',
        plain:
          'h-auto w-auto min-w-0 border-0 border-none bg-transparent p-0 text-[12.5px] leading-none tracking-[0.04em] text-muted normal-nums',
      },
    },
    compoundVariants: [
      { size: 'md', wide: false, class: 'p-0' },
      {
        tone: 'overlay',
        variant: ['outline', 'dashed'],
        class: '[--cap:transparent] [--edge:var(--kbd-overlay-outline-edge)]',
      },
      { tone: 'overlay', variant: 'ghost', class: '[--cap:var(--kbd-overlay-ghost-cap)]' },
      { size: 'sm', symbol: true, class: 'text-[12.5px] leading-none' },
      { look: 'plain', symbol: true, class: 'text-[14px] leading-none' },
      { look: 'plain', tone: 'overlay', class: 'text-(color:--kbd-plain-overlay-ink)' },
    ],
  },
);

export { kbdKeyStyles };
