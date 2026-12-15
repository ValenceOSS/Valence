import { buttonStyles } from '@ValenceUI/Button/buttonStyles';
import { cn } from '@ValenceUI/cn';
import { FIELD_SURFACE } from '@ValenceUI/tokens/FIELD_SURFACE';

const JOINED_SIZE = 'size-9 coarse:size-11';

const DIVIDER =
  'relative before:pointer-events-none before:absolute before:inset-y-2.5 before:start-0 before:w-px';

const FLIPS = '[&_svg]:transition-transform [&[data-state=open]_svg]:rotate-180';

const PARTED_SQUARE = 'h-11 w-10 justify-center rounded-[0.75rem] rounded-s-[4px]';

const JOINED_LOOKS = {
  confirm: cn(
    buttonStyles({ variant: 'confirm', size: 'lg', isIconOnly: true, shape: 'joinsPrevious' }),
    JOINED_SIZE,
    DIVIDER,
    FLIPS,
    'before:bg-on-white/20 hover:bg-white-hover data-[state=open]:bg-white-hover text-on-white',
  ),
  secondary: cn(
    buttonStyles({ variant: 'secondary', size: 'lg', isIconOnly: true, shape: 'joinsPrevious' }),
    JOINED_SIZE,
    DIVIDER,
    FLIPS,
    'border-s-0 before:bg-[var(--surface-line)] data-[state=open]:bg-[var(--surface-active)]',
  ),
  raised: cn(
    buttonStyles({ variant: 'raised', size: 'lg', isIconOnly: true, shape: 'joinsPrevious' }),
    JOINED_SIZE,
    DIVIDER,
    FLIPS,
    'border-s-0 shadow-none before:bg-[var(--surface-line)] data-[state=open]:brightness-125',
  ),
  confirmParted: cn(
    buttonStyles({ variant: 'confirm', size: 'none', isIconOnly: true, shape: 'bare' }),
    PARTED_SQUARE,
    FLIPS,
    'inline-flex items-center text-on-white shadow-[var(--shadow-lifted)] hover:bg-white-hover data-[state=open]:bg-white-hover',
  ),
  secondaryParted: cn(
    buttonStyles({ variant: 'secondary', size: 'none', isIconOnly: true, shape: 'bare' }),
    PARTED_SQUARE,
    FLIPS,
    'inline-flex items-center data-[state=open]:bg-[var(--surface-active)]',
  ),
  raisedParted: cn(
    buttonStyles({ variant: 'raised', size: 'none', isIconOnly: true, shape: 'bare' }),
    PARTED_SQUARE,
    FLIPS,
    'inline-flex items-center data-[state=open]:brightness-125',
  ),
  track: cn(
    'inline-flex min-w-0 divide-x divide-[var(--surface-line)] overflow-hidden rounded-lg',
    'border border-[var(--surface-line)] bg-[var(--surface-hover)] backdrop-blur-xl',
  ),
  segment: cn(
    'h-[calc(2rem-2px)] gap-1.5 px-3 text-[0.8125rem] font-medium text-text/70',
    'transition-colors duration-[var(--duration-fast)] hover:text-text data-[state=open]:text-text',
    'hover:bg-[var(--surface-active)] data-[state=open]:bg-[var(--surface-active)]',
    FLIPS,
  ),
  field: cn(
    'h-8 gap-1.5 px-3 text-[0.8125rem] font-medium text-text',
    FIELD_SURFACE,
    'rounded-s-none border-s-0',
    'hover:border-[var(--surface-divider)] hover:bg-[var(--surface-active)] data-[state=open]:bg-[var(--surface-active)]',
    DIVIDER,
    'before:inset-y-1.5 before:bg-[var(--surface-line)]',
    FLIPS,
  ),
} as const;

export { JOINED_LOOKS };
