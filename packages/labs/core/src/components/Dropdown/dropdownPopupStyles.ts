import { cva } from 'class-variance-authority';

const dropdownPopupStyles = cva(
  'dd-popup v-menu-popup relative min-w-[200px] overflow-y-auto overscroll-contain [scrollbar-width:thin] origin-(--transform-origin) rounded-[calc(var(--item-r)+6px)] border border-border bg-raised p-[5px] [font:14px/1.3_var(--sans)] text-text [outline:0] will-change-[transform,clip-path] [--item-r:calc(34px*var(--round))] *:not-[.dd-hl]:animate-[rise_0.25s_ease-out_both] *:not-[.dd-hl]:[animation-delay:calc((sibling-index()-1)*30ms)] motion-reduce:*:not-[.dd-hl]:[animation-name:fade]',
);

export { dropdownPopupStyles };
