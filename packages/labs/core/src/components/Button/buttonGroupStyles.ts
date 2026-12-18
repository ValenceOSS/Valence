import { cva } from 'class-variance-authority';

const SPLIT_GHOST = '[data-split][data-variant=ghost]';

const buttonGroupStyles = cva(
  [
    'v-btn-group inline-flex items-center isolation-auto',
    '[&>.v-btn]:rounded-none',
    '[&>.v-btn:first-of-type]:rounded-ss-(--radius) [&>.v-btn:first-of-type]:rounded-es-(--radius)',
    '[&>.v-btn:last-of-type]:rounded-se-(--radius) [&>.v-btn:last-of-type]:rounded-ee-(--radius)',
    '[&>.v-btn:not(:first-of-type)]:ms-0 [&>.v-btn:not(:first-of-type)]:border-s-0',
    '[&[data-split]>.v-btn:not(:first-of-type)]:ms-0 [&[data-split]>.v-btn:not(:first-of-type)]:border-s [&[data-split]>.v-btn:not(:first-of-type)]:border-s-[color-mix(in_oklab,var(--on-tone)_25%,transparent)]',
    '[&[data-split]:is([data-variant=secondary],[data-variant=outline])>.v-btn:not(:first-of-type)]:ms-0 [&[data-split]:is([data-variant=secondary],[data-variant=outline])>.v-btn:not(:first-of-type)]:border-s-0',
    '[&:not([data-split])>.v-btn[data-icon-only]]:w-auto [&:not([data-split])>.v-btn[data-icon-only]]:min-w-[calc(var(--h)*1.3)]',
    '[&[data-variant=ghost]:not([data-split])]:gap-0.5',
    '[&[data-variant=ghost]:not([data-split])>.v-btn]:m-0 [&[data-variant=ghost]:not([data-split])>.v-btn]:rounded-(--radius)',
    `[&${SPLIT_GHOST}>.v-btn.v-btn]:m-0 [&${SPLIT_GHOST}>.v-btn.v-btn]:rounded-none`,
    `[&${SPLIT_GHOST}>.v-btn.v-btn:first-of-type]:rounded-ss-(--radius) [&${SPLIT_GHOST}>.v-btn.v-btn:first-of-type]:rounded-es-(--radius)`,
    `[&${SPLIT_GHOST}>.v-btn.v-btn:last-of-type]:rounded-se-(--radius) [&${SPLIT_GHOST}>.v-btn.v-btn:last-of-type]:rounded-ee-(--radius)`,
    `[&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:w-(--h) [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:flex-none [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:justify-center [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:border-s [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:border-s-transparent [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:p-0`,
    `[&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:transition-[background-color,border-color] [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:duration-150 [&${SPLIT_GHOST}>.v-btn:not(:first-of-type)]:ease-[ease]`,
    `[&${SPLIT_GHOST}:has(>[data-popup-open])>.v-btn:not([data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_5%,transparent)]`,
    `[&${SPLIT_GHOST}:has(>[data-popup-open])>.v-btn:not(:first-of-type)]:border-s-[color-mix(in_oklab,var(--color-text)_14%,transparent)]`,
    `pointer-fine:[@media(hover:hover)]:[&${SPLIT_GHOST}:hover>.v-btn:not(:hover,[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_5%,transparent)]`,
    `pointer-fine:[@media(hover:hover)]:[&${SPLIT_GHOST}:hover>.v-btn:not(:first-of-type)]:border-s-[color-mix(in_oklab,var(--color-text)_14%,transparent)]`,
    '[&>.v-btn:is(:hover,:focus-visible,[data-pressed])]:z-1',
    '[&:has(>[data-anchor])>.v-btn.v-btn]:z-60',
    '[&>.v-btn[data-disabled]:not([data-loading])]:bg-transparent [&>.v-btn[data-disabled]:not([data-loading])]:opacity-100',
    '[&>.v-btn[data-disabled]:not([data-loading])>*]:opacity-45',
  ].join(' '),
);

export { buttonGroupStyles };
