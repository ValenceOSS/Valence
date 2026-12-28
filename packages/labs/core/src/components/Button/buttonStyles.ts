import { cva } from 'class-variance-authority';

const buttonStyles = cva(
  [
    'v-btn group/btn relative inline-flex h-(--h) shrink-0 cursor-pointer appearance-none items-center justify-center gap-2 rounded-(--radius) border border-transparent px-(--px) py-0 whitespace-nowrap select-none',
    '[--ease-quint:cubic-bezier(0.22,1,0.36,1)] [--fs:14px] [--h:36px] [--mark:var(--tone)] [--on-tone:var(--color-surface)] [--px:14px] [--radius:calc(var(--h)*var(--round))] [--tone:var(--color-text)]',
    'font-(family-name:--sans) text-(length:--fs) leading-none font-medium',
    'transition-[background-color,color,border-color,transform,box-shadow] duration-[0.15s,0.15s,0.15s,var(--bounce-dur),0.15s] ease-[ease,ease,ease,var(--bounce-ease),ease]',
    'motion-reduce:transition-[background-color,color,border-color] motion-reduce:duration-150 motion-reduce:ease-[ease]',
    '[-webkit-tap-highlight-color:transparent] [&_svg.v-ic]:size-[calc(var(--fs)*1.15)] [&_svg.v-ic]:flex-none',
    'active:not-data-disabled:not-data-[variant=link]:[transform:scale(0.93)] active:not-data-disabled:not-data-[variant=link]:[transition-duration:0.15s,0.15s,0.15s,0.1s,0.15s] motion-reduce:active:[transform:none]!',
    'focus-visible:outline-offset-(--focus-offset) focus-visible:[outline:var(--focus-ring)]',
    'data-disabled:not-data-loading:cursor-not-allowed data-disabled:not-data-loading:opacity-45',
    'data-loading:cursor-progress data-loading:[&>*:not([data-slot=dash],[data-slot=busy])]:invisible',
    'data-hold:overflow-hidden data-hold:touch-none data-hold:select-none data-hold:[-webkit-touch-callout:none]',
    'data-holding:transition-[scale] data-holding:duration-[0.16s] data-holding:ease-(--ease-out) data-holding:[scale:0.97] motion-reduce:data-holding:[scale:1]',
    'data-confirmed:animate-[v-btn-confirmed_0.16s_var(--ease-out)] motion-reduce:data-confirmed:animate-none',
    'data-anchor:z-60',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: [
          '[--tone:var(--color-primary)] [--on-tone:var(--color-on-primary)] [--mark:var(--on-tone)] bg-(--tone) text-(--on-tone)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_86%,var(--color-surface))]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_80%,var(--on-tone))]',
        ].join(' '),
        error: [
          '[--tone:var(--color-error)] [--on-tone:var(--color-error-on)] [--mark:var(--on-tone)] bg-(--tone) text-(--on-tone)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_91%,var(--color-black))]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_84%,var(--color-black))]',
        ].join(' '),
        success: [
          '[--tone:var(--color-success)] [--on-tone:var(--color-success-on)] [--mark:var(--on-tone)] bg-(--tone) text-(--on-tone)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_91%,var(--color-black))]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_84%,var(--color-black))]',
        ].join(' '),
        warning: [
          '[--tone:var(--color-warning)] [--on-tone:var(--color-warning-on)] [--mark:var(--on-tone)] bg-(--tone) text-(--on-tone)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_91%,var(--color-black))]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_84%,var(--color-black))]',
        ].join(' '),
        info: [
          '[--tone:var(--color-info)] [--on-tone:var(--color-info-on)] [--mark:var(--on-tone)] bg-(--tone) text-(--on-tone)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_91%,var(--color-black))]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_84%,var(--color-black))]',
        ].join(' '),
        secondary: [
          'border-line bg-wash text-text',
          'pointer-fine:hover:not-data-disabled:bg-wash-hover',
          '[&:is([data-pressed],[data-popup-open])]:border-[color-mix(in_oklab,var(--color-text)_30%,transparent)] [&:is([data-pressed],[data-popup-open])]:bg-wash-hover',
        ].join(' '),
        'secondary-danger': [
          'border-line bg-wash text-(--color-error-ink)',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--color-error)_14%,transparent)]',
          '[&:is([data-pressed],[data-popup-open])]:border-[color-mix(in_oklab,var(--color-error)_40%,transparent)] [&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--color-error)_20%,transparent)]',
        ].join(' '),
        outline: [
          'border-[color-mix(in_oklab,var(--color-text)_26%,transparent)] bg-transparent text-text',
          'pointer-fine:hover:not-data-disabled:bg-wash',
          '[&:is([data-pressed],[data-popup-open])]:border-[color-mix(in_oklab,var(--color-text)_45%,transparent)] [&:is([data-pressed],[data-popup-open])]:bg-wash-hover',
        ].join(' '),
        dashed: [
          'border-transparent bg-transparent text-[color-mix(in_oklab,var(--color-text)_82%,transparent)]',
          '[--dash:color-mix(in_oklab,var(--color-text)_35%,transparent)] [--sw:max(2px,calc(var(--fs)*0.15))]',
          'pointer-fine:hover:not-data-disabled:text-text pointer-fine:hover:not-data-disabled:[--dash:color-mix(in_oklab,var(--color-text)_50%,transparent)]',
          '[&:is([data-pressed],[data-popup-open])]:text-text [&:is([data-pressed],[data-popup-open])]:[--dash:color-mix(in_oklab,var(--color-text)_55%,transparent)]',
        ].join(' '),
        ghost: [
          'bg-transparent text-text',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_9%,transparent)]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_13%,transparent)]',
        ].join(' '),
        subtle: [
          'bg-transparent text-muted hover:text-text',
          'pointer-fine:hover:not-data-disabled:bg-[color-mix(in_oklab,var(--tone)_9%,transparent)]',
          '[&:is([data-pressed],[data-popup-open])]:bg-[color-mix(in_oklab,var(--tone)_13%,transparent)]',
        ].join(' '),
        link: [
          'h-auto bg-transparent px-0 text-text underline decoration-[color-mix(in_oklab,currentColor_35%,transparent)] underline-offset-3',
          'pointer-fine:hover:not-data-disabled:decoration-current',
        ].join(' '),
        plain: 'h-auto rounded-(--r) bg-transparent p-0 [font-weight:inherit] text-inherit',
        glass: [
          '[--tone:var(--color-white)] border-(--glass-edge) bg-(--glass-fill) text-white backdrop-blur-[18px] backdrop-saturate-160',
          'pointer-fine:hover:not-data-disabled:bg-(--glass-fill-hover)',
          '[&:is([data-pressed],[data-popup-open])]:border-(--glass-edge-pressed) [&:is([data-pressed],[data-popup-open])]:bg-(--glass-fill-pressed)',
          'focus-visible:outline-(--glass-ring)',
        ].join(' '),
      },
      size: {
        xs: 'gap-1.5 [--fs:12.5px] [--h:26px] [--px:9px]',
        sm: 'gap-1.5 [--fs:13px] [--h:30px] [--px:11px]',
        md: '',
        lg: '[--fs:16px] [--h:44px] [--px:20px]',
        xl: 'gap-3 [--fs:19px] [--h:56px] [--px:26px]',
      },
      shape: { rounded: '', pill: '[--radius:999px]' },
      iconOnly: { true: 'w-(--h) px-0', false: '' },
      avatar: { true: 'gap-2.5 ps-1', false: '' },
      shadow: { true: '', false: '' },
    },
    compoundVariants: [
      {
        shadow: true,
        variant: [
          'primary',
          'secondary',
          'secondary-danger',
          'outline',
          'error',
          'success',
          'warning',
          'info',
        ],
        class: '[box-shadow:var(--shadow-raise)]',
      },
      { shadow: true, variant: 'glass', class: '[box-shadow:var(--glass-shadow)]' },
      { shape: 'pill', iconOnly: true, class: '[corner-shape:round]' },
      { shape: 'pill', avatar: true, class: '[corner-shape:round]' },
    ],
    defaultVariants: {
      variant: 'secondary',
      size: 'md',
      shape: 'rounded',
      iconOnly: false,
      avatar: false,
      shadow: false,
    },
  },
);

export { buttonStyles };
