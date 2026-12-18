import { cva } from 'class-variance-authority';

const UNDERLINED = [
  'relative font-[550] aria-[current=page]:data-text:after:hidden underline decoration-[color:var(--faint)] decoration-[length:1.5px] underline-offset-[0.28em] transition-[color] duration-150 ease-[ease] [--faint:color-mix(in_oklab,currentColor_32%,transparent)] [--line:var(--color-text)] [text-decoration-skip-ink:auto]',
  'data-text:after:pointer-events-none data-text:after:absolute data-text:after:inset-0 data-text:after:content-[attr(data-text)] data-text:after:text-(--line) data-text:after:whitespace-nowrap data-text:after:[line-height:normal] data-text:after:underline data-text:after:decoration-[length:1.5px] data-text:after:decoration-[color:var(--line)] data-text:after:underline-offset-[0.28em] data-text:after:[text-decoration-skip-ink:auto] data-text:after:[-webkit-text-fill-color:transparent] data-text:after:[clip-path:inset(-0.5em_100%_-0.5em_0)] data-text:after:transition-[clip-path] data-text:after:duration-250 data-text:after:ease-[cubic-bezier(0.23,1,0.32,1)] rtl:data-text:after:[clip-path:inset(-0.5em_0_-0.5em_100%)] pointer-fine:hover:data-text:after:[clip-path:inset(-0.5em_0_-0.5em_0)] pointer-fine:hover:data-text:after:duration-380 pointer-fine:hover:data-text:after:ease-[cubic-bezier(0.45,0,0.2,1)] motion-reduce:data-text:after:transition-none! motion-reduce:data-text:after:duration-0! motion-reduce:data-text:after:ease-[ease]!',
].join(' ');

const linkStyles = cva(
  'group/link v-link rounded-[4px] text-inherit [outline:none] [-webkit-tap-highlight-color:transparent] focus-visible:[box-shadow:0_0_0_2px_var(--color-ring)] active:opacity-75',
  {
    variants: {
      look: {
        text: `${UNDERLINED} text-text pointer-fine:hover:text-[color-mix(in_oklab,var(--color-text)_65%,transparent)]`,
        muted: `${UNDERLINED} text-muted [--faint:transparent] pointer-fine:hover:text-text`,
        bare: '',
      },
      current: { true: '', false: '' },
    },
    compoundVariants: [
      { look: ['text', 'muted'], current: true, class: 'text-text [--faint:var(--line)]' },
    ],
  },
);

export { linkStyles };
