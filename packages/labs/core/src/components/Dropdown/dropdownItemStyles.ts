import { cva } from 'class-variance-authority';

const dropdownItemStyles = cva(
  'group/item dd-item relative z-1 flex cursor-pointer items-center gap-2.5 rounded-(--item-r) px-2.5 py-2 [outline:0] select-none [&_.v-switch-mark]:pointer-events-none [&_.v-switch-mark]:ms-auto [&>svg]:size-4 [&>svg]:flex-none [&>svg]:text-muted [&>svg]:transition-[color] [&>svg]:duration-150 [&>svg]:ease-[ease] data-current:[&>svg]:text-text data-highlighted:not-data-[tone=error]:[&>svg]:text-text data-disabled:cursor-not-allowed data-disabled:opacity-45 data-[tone=error]:text-error-ink data-[tone=error]:data-highlighted:text-[color-mix(in_oklab,var(--color-error)_85%,var(--color-text))] data-[tone=error]:[&>svg]:text-current',
);

export { dropdownItemStyles };
